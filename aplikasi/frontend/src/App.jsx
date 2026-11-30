import { useEffect, useRef, useState } from 'react'

// Alamat API: otomatis memakai alamat laptop yang sedang dibuka di browser,
// jadi bisa dipakai dari HP. Bisa ditimpa lewat VITE_API_URL di file .env
const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:8000`

const KELAS = [
  { key: 'mentah', nama: 'Mentah', warna: '#6D28D9', pucat: '#EDE5FB', teks: '#4C1D95' },
  { key: 'mengkal', nama: 'Mengkal', warna: '#B45309', pucat: '#FDEFC8', teks: '#6B4200' },
  { key: 'matang', nama: 'Matang', warna: '#15803D', pucat: '#DCF2E3', teks: '#14532D' },
  { key: 'lewat_matang', nama: 'Lewat Matang', warna: '#B91C1C', pucat: '#F9DADA', teks: '#7F1D1D' },
]

const IkonKamera = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
)

const IkonDaun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 21V9M12 9c0-4 3-6 8-6-1 4-3 6-8 6zM12 12c0-3-2-5-7-5 1 3 3 5 7 5z" />
  </svg>
)

export default function App() {
  const [mode, setMode] = useState(() => (window.innerWidth < 768 ? 'hp' : 'desktop'))
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [hasil, setHasil] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const kameraRef = useRef(null)
  const galeriRef = useRef(null)
  const hp = mode === 'hp'

  // Bersihkan URL pratinjau lama saat foto diganti atau komponen ditutup
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const pilihFile = (f) => {
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG atau PNG).')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setHasil(null)
    setError('')
  }

  const onInput = (e) => {
    pilihFile(e.target.files[0])
    e.target.value = '' // supaya foto yang sama bisa dipilih ulang
  }

  const reset = () => {
    setFile(null)
    setPreview('')
    setHasil(null)
    setError('')
  }

  const klasifikasi = async () => {
    if (!file) {
      setError('Pilih atau ambil foto dulu.')
      return
    }
    setLoading(true)
    setError('')
    setHasil(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`${API}/klasifikasi`, { method: 'POST', body: form })
      if (!res.ok) throw new Error('Server menolak foto ini.')
      setHasil(await res.json())
    } catch (err) {
      setError(err.message === 'Server menolak foto ini.'
        ? err.message
        : 'Tidak dapat terhubung ke server. Pastikan server API sudah menyala.')
    } finally {
      setLoading(false)
    }
  }

  const btn = `min-h-[50px] rounded-xl border px-5 text-[15px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60 ${hp ? 'w-full' : ''}`
  const btnPri = `${btn} border-[#123524] bg-[#123524] text-white`
  const btnOut = `${btn} border-[#123524] bg-white text-[#123524]`
  const btnAcc = `${btn} border-[#E8892B] bg-[#E8892B] text-[#14231A]`

  const aktif = hasil?.label
  const kelasAktif = KELAS.find((k) => k.key === aktif)
  const lebar = hp ? 'max-w-[420px]' : 'max-w-[1080px]'

  return (
    <div className="min-h-screen bg-[#F3F4EE] text-[#14231A]" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
      />

      <header className="bg-[#123524] text-white">
        <div className={`mx-auto flex items-center gap-3 px-4 py-3 ${lebar}`}>
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[#E8892B]"><IkonDaun /></span>
          <span className="text-lg font-bold" style={{ fontFamily: "'Bricolage Grotesque', serif" }}>TBS Vision</span>
          <div className="ml-auto flex gap-1 rounded-xl bg-[#1E4D35] p-1" role="group" aria-label="Mode tampilan">
            {[['desktop', 'Desktop'], ['hp', 'HP']].map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={mode === k}
                onClick={() => setMode(k)}
                className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${mode === k ? 'bg-white text-[#123524]' : 'text-[#DDE8DF]'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className={`mx-auto flex flex-col px-4 ${lebar} ${hp ? 'gap-4 py-5' : 'gap-7 py-10'}`}>
        <div className="text-center">
          <h1 className={`font-bold tracking-tight ${hp ? 'text-[26px]' : 'text-4xl'}`} style={{ fontFamily: "'Bricolage Grotesque', serif" }}>
            Klasifikasi Kematangan TBS
          </h1>
          <p className={`mt-2 text-[#5B6B60] ${hp ? 'text-[13px]' : 'text-[15px] font-bold italic'}`}>
            Unggah foto tandan buah segar, lalu lihat tingkat kematangannya.
          </p>
        </div>

        <section className={`grid ${hp ? 'grid-cols-1 gap-4' : 'grid-cols-2 gap-6'}`}>
          {/* Kartu foto */}
          <div className={`flex flex-col rounded-2xl border border-[#E1E6DB] bg-white ${hp ? 'gap-3 p-4' : 'gap-4 p-7'}`}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: "'Bricolage Grotesque', serif" }}>Foto TBS</h2>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); pilihFile(e.dataTransfer.files[0]) }}
              className={`flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#B9C7BC] bg-[#F8F9F5] text-center text-sm text-[#5B6B60] ${hp ? 'h-[210px]' : 'h-[300px]'}`}
            >
              {preview ? (
                <img src={preview} alt="Pratinjau foto TBS" className="h-full w-full object-contain" />
              ) : (
                <div className="flex flex-col items-center gap-2 px-4">
                  <IkonKamera />
                  <span>{hp ? 'Pratinjau foto muncul di sini' : 'Seret foto ke sini, atau tekan Pilih Foto'}</span>
                </div>
              )}
            </div>

            <input ref={kameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onInput} />
            <input ref={galeriRef} type="file" accept="image/*" className="hidden" onChange={onInput} />

            <div className={`flex gap-3 ${hp ? 'flex-col' : 'flex-wrap'}`}>
              {hp ? (
                <>
                  <button type="button" className={btnPri} onClick={() => kameraRef.current.click()}>
                    <IkonKamera /> Ambil Foto
                  </button>
                  <button type="button" className={btnOut} onClick={() => galeriRef.current.click()}>
                    Pilih dari Galeri
                  </button>
                </>
              ) : (
                <button type="button" className={btnPri} onClick={() => galeriRef.current.click()}>
                  Pilih Foto
                </button>
              )}
              <button type="button" className={btnAcc} onClick={klasifikasi} disabled={loading}>
                {loading ? 'Memproses…' : 'Klasifikasi'}
              </button>
              {!hp && (
                <button type="button" className={btnOut} onClick={reset}>Reset</button>
              )}
            </div>
          </div>

          {/* Kartu hasil */}
          <div className={`flex flex-col rounded-2xl border border-[#E1E6DB] bg-white ${hp ? 'gap-3 p-4' : 'gap-4 p-7'}`}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: "'Bricolage Grotesque', serif" }}>Hasil</h2>

            {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
            {loading && <p className="text-sm text-[#5B6B60]">Memproses foto, tunggu beberapa detik…</p>}
            {!hasil && !loading && !error && (
              <p className="text-sm text-[#5B6B60]">Pilih foto lalu tekan Klasifikasi.</p>
            )}

            {hasil && (
              <div className={`flex flex-col gap-3 ${hp ? 'items-center text-center' : ''}`}>
                <span
                  className={`self-start rounded-full px-6 py-1.5 font-bold text-white ${hp ? 'self-center text-[26px]' : 'text-[32px]'}`}
                  style={{ background: kelasAktif ? kelasAktif.warna : '#4B5563', fontFamily: "'Bricolage Grotesque', serif" }}
                >
                  {hasil.nama}
                </span>
                <p className={hp ? 'text-sm leading-relaxed' : 'text-base leading-relaxed'}>{hasil.ket}</p>
              </div>
            )}

            <div className={`mt-1 grid gap-2 ${hp ? 'grid-cols-2' : 'grid-cols-4'}`} aria-label="Skala kematangan">
              {KELAS.map((k) => {
                const on = aktif === k.key
                return (
                  <div
                    key={k.key}
                    className="rounded-[10px] border-2 px-1.5 py-3 text-center text-xs font-semibold"
                    style={{
                      background: on ? k.warna : k.pucat,
                      color: on ? '#fff' : k.teks,
                      borderColor: on ? '#123524' : 'transparent',
                    }}
                  >
                    {k.nama}
                  </div>
                )
              })}
            </div>

            {hasil && (
              <p className={`text-xs text-[#5B6B60] ${hp ? 'text-center' : ''}`}>Waktu inferensi: {hasil.detik} detik</p>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
