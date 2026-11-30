import io
import threading
import time
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from peft import PeftModel
from PIL import Image
from transformers import AutoModelForMultimodalLM, AutoProcessor, BitsAndBytesConfig

# ---- Konfigurasi (sama dengan notebook SEL 1 dan SEL 2) ----
MODEL_ID = "Qwen/Qwen3.5-2B"
ADAPTER_DIR = r"C:\SKRIPSI\hasil_finetuning_v2b\adapter_final_v2"
CLASS_NAMES = ["lewat_matang", "matang", "mengkal", "mentah"]
IMG_SIZE = 448

PROMPT = ("Kamu adalah ahli pertanian kelapa sawit. Lihat gambar tandan buah segar (TBS) ini, "
          "lalu klasifikasikan tingkat kematangannya ke SATU dari kategori berikut: "
          + ", ".join(CLASS_NAMES) + ". Jawab hanya dengan nama kategorinya saja.")

INFO = {
    "mentah":       {"nama": "Mentah",       "ket": "Buah masih belum siap. Belum waktunya dipanen."},
    "mengkal":      {"nama": "Mengkal",      "ket": "Buah setengah matang. Sebaiknya tunggu sebentar lagi."},
    "matang":       {"nama": "Matang",       "ket": "Kondisi optimal. Siap dipanen."},
    "lewat_matang": {"nama": "Lewat Matang", "ket": "Buah sudah terlalu matang. Segera dipanen agar kualitas tidak turun."},
}

state = {}
gpu_lock = threading.Lock()   # satu inferensi pada satu waktu (VRAM terbatas)


def parse_label(teks):
    t = teks.strip().lower()
    if t in CLASS_NAMES:
        return t
    for c in sorted(CLASS_NAMES, key=len, reverse=True):   # lewat_matang dicek sebelum matang
        if c in t:
            return c
    return "tidak_valid"


def prediksi(image):
    processor, model = state["processor"], state["model"]
    msgs = [{"role": "user", "content": [{"type": "image"}, {"type": "text", "text": PROMPT}]}]
    text = processor.apply_chat_template(msgs, tokenize=False, add_generation_prompt=True)
    inputs = processor(text=text, images=image, return_tensors="pt").to(model.device)
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=60, do_sample=False, use_cache=True)
    hasil = processor.decode(out[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
    if "</think>" in hasil:
        hasil = hasil.split("</think>")[-1]
    return parse_label(hasil)


@asynccontextmanager
async def lifespan(app):
    # Model dimuat sekali saat server menyala
    assert torch.cuda.is_available(), "GPU tidak terdeteksi."
    bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                             bnb_4bit_compute_dtype=torch.float16)
    state["processor"] = AutoProcessor.from_pretrained(MODEL_ID, local_files_only=True)
    base = AutoModelForMultimodalLM.from_pretrained(
        MODEL_ID, quantization_config=bnb, device_map="auto", local_files_only=True)
    model = PeftModel.from_pretrained(base, ADAPTER_DIR)
    model.eval()
    state["model"] = model
    print("Model + adapter siap:", ADAPTER_DIR)
    yield
    state.clear()


app = FastAPI(title="API Klasifikasi TBS Sawit", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "model_siap": "model" in state}


@app.post("/klasifikasi")
def klasifikasi(file: UploadFile = File(...)):
    try:
        gambar = Image.open(io.BytesIO(file.file.read())).convert("RGB").resize((IMG_SIZE, IMG_SIZE))
    except Exception:
        raise HTTPException(status_code=400, detail="File bukan gambar yang valid.")

    t0 = time.time()
    with gpu_lock:
        label = prediksi(gambar)
    detik = round(time.time() - t0, 1)

    info = INFO.get(label)
    return {
        "label": label,
        "valid": info is not None,
        "nama": info["nama"] if info else "Tidak dapat dikenali",
        "ket": info["ket"] if info else "Model tidak memberi jawaban yang valid. Coba foto yang lebih jelas.",
        "detik": detik,
    }
