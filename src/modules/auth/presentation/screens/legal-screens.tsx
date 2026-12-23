import Link from "next/link";
import { ContactLink, LegalList, LegalPage, LegalSection, LegalText } from "../components/legal-parts";

/**
 * Syarat Layanan dan Kebijakan Privasi. Isinya harus sesuai dengan yang benar-benar dilakukan aplikasi:
 * kalau ada data baru yang disimpan atau layanan pihak ketiga baru (misalnya analytics atau error tracker),
 * perbarui teks dan tanggalnya di perubahan yang sama.
 */
const UPDATED_AT = "23 Desember 2026";

export function TermsScreen() {
  return (
    <LegalPage title="Syarat Layanan" intro="Aturan memakai Flowca. Dengan membuat akun, kamu menyetujui isi halaman ini." updatedAt={UPDATED_AT}>
      <LegalSection title="Tentang Flowca">
        <LegalText>
          Flowca adalah aplikasi web untuk mencatat pemasukan, pengeluaran, transfer, dan anggaran pribadi. Flowca bukan bank atau dompet digital. Akun
          seperti “BCA” atau “GoPay” di Flowca hanya catatan yang kamu buat sendiri. Flowca tidak terhubung ke rekeningmu dan tidak bisa memindahkan uang.
        </LegalText>
      </LegalSection>
      <LegalSection title="Akunmu">
        <LegalText>
          Gunakan email milikmu sendiri dan jaga kerahasiaan password-mu. Kalau kamu merasa akunmu dipakai orang lain, segera ganti password lewat Lupa
          password di layar Masuk.
        </LegalText>
        <LegalText>Kalau kamu belum berusia 18 tahun, minta izin orang tua atau wali sebelum memakai Flowca.</LegalText>
      </LegalSection>
      <LegalSection title="Catat cepat memakai AI">
        <LegalText>
          Catat cepat membaca kalimat dan foto nota dengan bantuan AI, dan hasilnya bisa salah. Periksa nominal, kategori, akun, dan tanggalnya sebelum
          menekan Simpan. Jangan kirim foto yang memuat data rahasia, misalnya PIN atau nomor kartu lengkap.
        </LegalText>
      </LegalSection>
      <LegalSection title="Yang tidak boleh dilakukan">
        <LegalText>
          Jangan memakai Flowca untuk kegiatan yang melanggar hukum, mencoba membuka data pengguna lain, atau mengganggu layanan, misalnya dengan mengirim
          permintaan otomatis dalam jumlah besar. Akun yang melakukannya bisa dihentikan.
        </LegalText>
      </LegalSection>
      <LegalSection title="Bukan nasihat keuangan">
        <LegalText>
          Ringkasan dan anggaran di Flowca dihitung dari catatanmu sendiri. Angkanya bisa berbeda dari saldo aslimu, dan bukan nasihat keuangan, pajak, atau
          investasi.
        </LegalText>
      </LegalSection>
      <LegalSection title="Ketersediaan layanan">
        <LegalText>
          Flowca disediakan apa adanya. Layanan bisa terganggu, berubah, atau dihentikan, dan catatan bisa hilang karena gangguan teknis. Simpan salinan
          sendiri untuk catatan yang penting. Sejauh diizinkan hukum yang berlaku, Flowca tidak bertanggung jawab atas kerugian akibat gangguan layanan atau
          keputusan yang dibuat berdasarkan catatan di aplikasi.
        </LegalText>
      </LegalSection>
      <LegalSection title="Data dan catatanmu">
        <LegalText>
          Catatan yang kamu buat tetap milikmu. Cara Flowca menyimpan dan memproses datamu dijelaskan di{" "}
          <Link href="/privacy" className="font-bold">
            Kebijakan Privasi
          </Link>
          .
        </LegalText>
      </LegalSection>
      <LegalSection title="Perubahan dan kontak">
        <LegalText>
          Kalau syarat ini berubah, versi terbaru dan tanggal berlakunya ditampilkan di halaman ini. Syarat ini mengikuti hukum Republik Indonesia. Untuk
          pertanyaan atau permintaan menutup akun, kirim email ke <ContactLink />.
        </LegalText>
      </LegalSection>
    </LegalPage>
  );
}

export function PrivacyScreen() {
  return (
    <LegalPage title="Kebijakan Privasi" intro="Data apa yang Flowca simpan, siapa yang ikut memprosesnya, dan apa yang bisa kamu minta." updatedAt={UPDATED_AT}>
      <LegalSection title="Data yang disimpan">
        <LegalList
          items={[
            { term: "Profil", body: "nama, email, serta waktu akun dibuat dan waktu kamu menyetujui Syarat Layanan." },
            { term: "Password", body: "hanya disimpan dalam bentuk hash, jadi password aslimu tidak bisa dibaca dari database." },
            { term: "Masuk dengan Google", body: "nama, email, dan ID akun Google-mu. Flowca tidak menerima password Google-mu." },
            { term: "Catatan keuangan", body: "transaksi, nama dan saldo awal akun, kategori, dan anggaran yang kamu isi." },
            { term: "Log teknis", body: "alamat IP, jenis browser, halaman atau data yang diminta, dan waktunya. Dipakai untuk keamanan dan mencari penyebab error." },
          ]}
        />
        <LegalText>Data ini dipakai untuk menjalankan aplikasi. Flowca tidak menjual datamu, tidak menampilkan iklan, dan tidak memasang pelacak iklan.</LegalText>
      </LegalSection>
      <LegalSection title="Catat cepat dan AI">
        <LegalText>
          Saat kamu memakai Catat cepat, kalimat atau foto nota yang kamu kirim diproses oleh Claude, layanan AI milik Anthropic. Daftar kategori serta nama
          dan jenis akunmu ikut dikirim supaya hasilnya cocok dengan catatanmu. Nama profil, email, saldo, dan riwayat transaksimu tidak ikut dikirim, kecuali
          kamu sendiri menuliskannya di kalimat atau terlihat di foto.
        </LegalText>
        <LegalText>
          Flowca tidak menyimpan foto nota maupun kalimat aslinya. Yang tersimpan hanya transaksi setelah kamu menekan Simpan. Penanganan data di sisi
          Anthropic mengikuti{" "}
          <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noreferrer" className="font-bold">
            kebijakan Anthropic
          </a>
          . Kalau tidak ingin datamu diproses AI, catat lewat form manual.
        </LegalText>
      </LegalSection>
      <LegalSection title="Input suara">
        <LegalText>
          Input suara memakai fitur pengenalan suara dari browser-mu. Rekamannya bisa diproses oleh pembuat browser, misalnya Google atau Apple. Flowca hanya
          menerima teksnya, lalu teks itu diproses seperti kalimat Catat cepat lainnya.
        </LegalText>
      </LegalSection>
      <LegalSection title="Pihak yang ikut memproses data">
        <LegalList
          items={[
            { term: "Vercel", body: "menjalankan aplikasi dan menyimpan log teknis." },
            { term: "Supabase", body: "menyimpan database, dengan lokasi server di Singapura." },
            { term: "Anthropic", body: "membaca kalimat dan foto nota dari Catat cepat." },
            { term: "Google", body: "memproses login kalau kamu memilih masuk dengan Google." },
            { term: "Penyedia email", body: "mengirim link reset password ke alamat emailmu." },
          ]}
        />
        <LegalText>Sebagian layanan ini memproses data di luar Indonesia.</LegalText>
      </LegalSection>
      <LegalSection title="Cookie">
        <LegalText>
          Flowca hanya memakai cookie yang dibutuhkan untuk login: satu untuk menjaga kamu tetap masuk, dan satu cookie sementara selama proses masuk dengan
          Google. Tidak ada cookie iklan atau analitik.
        </LegalText>
      </LegalSection>
      <LegalSection title="Keamanan">
        <LegalText>
          Koneksi ke Flowca memakai HTTPS, dan setiap permintaan data diperiksa supaya kamu hanya bisa membuka catatanmu sendiri. Walaupun begitu, tidak ada
          sistem yang sepenuhnya bebas risiko.
        </LegalText>
      </LegalSection>
      <LegalSection title="Lama penyimpanan dan hakmu">
        <LegalText>
          Profil dan catatanmu disimpan selama akunmu masih ada. Kamu bisa mengubah nama, transaksi, akun, kategori, dan anggaranmu langsung di aplikasi. Untuk meminta salinan data,
          memperbaiki data lain, menarik persetujuan, atau menghapus akun beserta seluruh isinya, kirim email ke <ContactLink /> dari alamat email yang
          terdaftar di Flowca.
        </LegalText>
      </LegalSection>
      <LegalSection title="Perubahan kebijakan">
        <LegalText>
          Kalau kebijakan ini berubah, versi terbaru dan tanggal berlakunya ditampilkan di halaman ini. Aturan memakai aplikasi ada di{" "}
          <Link href="/terms" className="font-bold">
            Syarat Layanan
          </Link>
          .
        </LegalText>
      </LegalSection>
    </LegalPage>
  );
}
