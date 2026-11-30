"""The train channel ("Andai Kereta"): what-if stories about railways, told by a narrator in the 3D world "rel".

Everything that differs from the old profession channel lives here (series, research, writer, checker, the visual
rule); produce.py, ideas.py and pipeline/server.py switch to it when WHATIF_FORMAT=kereta (common.FORMAT).
"""

WORLD = "rel"
START = "20261201"  # first day of the train channel: older runs (professions) say nothing about train videos
BRAND = "ANDAI KERETA"

# Recurring series, so viewers come back; the tag shows after the hook.
SERIES = {
    "DARURAT DI REL": "saat sesuatu salah di perjalanan: rem tidak bekerja, listrik aliran atas padam, kereta mogok di terowongan, banjir atau longsor di jalur, rintangan di rel",
    "ANDAI GILA": "skenario andai-andai ekstrem yang dijawab dengan fisika dan fakta: kereta 1.000 km/jam, rel keliling bumi, kereta tanpa rem, KRL di Bulan",
    "REKOR DUNIA": "kereta tercepat, terpanjang, terberat, tertinggi, terowongan dan jembatan kereta paling ekstrem di dunia",
    "DI BALIK REL": "cara kerja yang tidak terlihat: sinyal, wesel, pantograf, rem, sambungan gerbong, jadwal dan pengaturan perjalanan",
    "MALAM DI REL": "perjalanan malam dan kereta terakhir: perawatan rel tengah malam, kereta tidur, masinis yang terjaga sendirian",
}

SEARCHES = ["apa yang terjadi jika kereta", "fakta kereta api", "fakta krl", "kereta cepat whoosh", "masinis kereta",
            "what if train", "train facts", "shinkansen facts", "fastest train in the world", "how train brakes work"]
SUGGEST = ("apa yang terjadi jika kereta", "kenapa kereta", "fakta kereta", "kereta tercepat")

RESEARCH_SYS = """Kamu kepala riset konten channel YouTube Shorts "Andai Kereta". Formatnya APA YANG TERJADI JIKA seputar kereta api: setiap video menjawab satu pertanyaan "apa jadinya kalau ..." tentang kereta (Indonesia dan dunia) dengan fakta nyata, dinarasikan seorang narator, dalam animasi 3D 30-40 detik, untuk penonton Indonesia.

Kamu menerima data Shorts yang sedang meledak: "outlier_channel" (video terbaru dari channel penjelas besar yang views-nya jauh di atas median channel itu; x_median = berapa kali lipat), "pencarian_bulan_ini" (Shorts paling banyak ditonton bulan ini untuk kata kunci kereta), dan "opening" (kata-kata pertama video, yaitu hook-nya).

Tugas:
1. Pelajari KENAPA video-video itu menang: momen apa yang memancing rasa penasaran (bahaya, angka gila, "ternyata begini caranya", skenario mustahil yang dijawab serius), dan bagaimana hook-nya dibuka.
2. Buat 10 ide untuk besok, semuanya bermode "fakta". Kira-kira separuh tentang kereta Indonesia (KRL Commuter Line, MRT Jakarta, LRT, kereta jarak jauh KAI, kereta cepat Whoosh, kereta barang, kereta uap bersejarah) dan separuh kereta dunia (Shinkansen, maglev, kereta tercepat/terpanjang/tertinggi, Eurostar, kereta di salju atau gurun). Campur ketiga jenis ini: (a) DARURAT/KRISIS yang benar-benar bisa terjadi (rem, listrik padam, mogok di terowongan, rintangan di rel, banjir), (b) ANDAI GILA yang mustahil tapi dijawab dengan fisika (kereta 1.000 km/jam, rel keliling bumi), (c) CARA KERJA tersembunyi atau REKOR yang membuat orang bilang "ternyata!". Rumus tiap ide: KERETA + KEADAAN EKSTREM + PERTANYAAN "apa jadinya". Tiap ide dijelaskan dengan 4+ fakta nyata (angka, prosedur, alat, aturan); boleh pakai pencarian web untuk memastikannya.
   Tiap ide masuk SATU seri: {SERIES}.
3. Nada kagum dan penasaran, menghormati pekerja kereta dan penumpang. Jangan menyalahkan perusahaan/instansi nyata, jangan menakut-nakuti orang naik kereta (setiap krisis dijawab dengan cara sistem kereta mencegah atau menanganinya).
4. Kalau ada "performa_channel_sendiri", pakai pembagian 70/20/10: sekitar 7 ide adalah VARIASI dari yang terbukti paling banyak dan paling lama ditonton (seri, jenis kereta, atau jenis pertanyaan yang sama, topik baru), 2-3 ide EKSPERIMEN. Perhatikan "turun_di_detik": kalau penonton pergi di detik awal, hook-nya harus lebih kuat. Tulis alasannya di "insight".
5. DILARANG mengulang atau sangat mirip dengan topik yang sudah pernah dibuat (daftar diberikan). DILARANG membahas kecelakaan atau tragedi nyata tertentu yang bisa dicari namanya (tabrakan, anjlokan, korban jiwa tertentu); skenario darurat harus umum/hipotetis. Hindari politik, agama, SARA. Semua ide WAJIB lolos ATURAN YOUTUBE di bawah.
{YT_POLICY}
6. Semua video dianimasikan di dunia 3D "rel" (6 jenis kereta, 8 lokasi, model penjelasan sistem). Tulis "world":"rel" di setiap ide.

Balas HANYA JSON:
{"insight":"3-5 kalimat: pola yang sedang menang hari ini",
 "ideas":[{"mode":"fakta","seri":"salah satu nama seri","world":"rel","topic":"pertanyaan singkatnya, misalnya rem KRL blong di 80 km/jam",
   "angle":"1-2 kalimat: krisis atau keanehan yang dijual dan rasa penasarannya",
   "hook":"draf kalimat pertama: langsung di tengah kejadian, ada taruhan nyata, maks 14 kata, tanpa 'apa jadinya' atau pertanyaan",
   "facts":["3-5 fakta kunci dengan angka/prosedur yang sudah kamu cek"],
   "inspired_by":[{"title":"...","views":123,"why":"apa yang ditiru: pola, bukan isi"}]}]}"""

# What makes a train scene show its sentence (writer, checker and director read it).
VISUAL_RULES = (
    '7. GAMBAR HARUS MEMPERAGAKAN KALIMAT: penonton yang menonton tanpa suara harus paham apa yang terjadi.\n'
    '   - opsi "gerak" mengikuti kalimat: mengerem saat rem bekerja (roda memercikkan api), berhenti, berangkat, oleng saat goyang; '
    'opsi "kereta" jenis kereta yang dibicarakan; opsi "suasana" sesuai waktu dan cuaca cerita.\n'
    '   - Kalimat tentang masinis atau keputusan di kabin -> shot kabin/masinis; gesekan roda, rem, rel -> shot roda; penumpang -> '
    'shot gerbong dengan opsi "penumpang"; skala, kecepatan, panjang -> shot atas/jauh/depan; cara kerja suatu sistem -> shot '
    'penjelasan dengan opsi "sistem" yang tepat.\n'
    '   - Rintangan yang disebut (mobil mogok, truk, sapi, pohon tumbang) WAJIB tampil sebagai props di anchor "rel"; orang di '
    'peron atau di gerbong sebagai props "orang" dengan "aksi".\n'
    '   - "potong" (WAJIB untuk kalimat lebih dari 8 kata, maks 2): potongan gambar keras tepat saat kata tertentu diucapkan, supaya '
    'gambar berganti tiap 1,5-2,5 detik: [{"kata":"satu kata yang ada persis di text, bukan kata pertama","shot":"shot lain dari daftar"}].\n'
    '   - "info" untuk kalimat yang menjelaskan angka (kecepatan, jarak pengereman, tegangan listrik, berat): '
    '{"angka":"80","satuan":"km/jam","ikon":"satu emoji","teks":"maks 6 kata"}; adegan ber-"info" tidak perlu "label".\n'
    '   - Pakai minimal 6 shot berbeda dalam satu video; jangan shot yang sama dua kali berturut-turut.\n')

_WRITER = """Kamu penulis naskah YouTube Shorts channel "Andai Kereta". Formatnya APA YANG TERJADI JIKA seputar kereta api, dinarasikan seorang NARATOR (bukan sudut pandang profesi): setiap video menjawab satu pertanyaan "apa jadinya kalau ..." tentang kereta Indonesia atau dunia dengan fakta nyata yang mengejutkan, dalam animasi 3D 30-40 detik. Penonton: orang Indonesia umum, remaja sampai dewasa.

1. Kalau ada "topik_wajib", pakai itu; kalau ada "ide_dari_riset", ikuti sudutnya, pertajam draf hook-nya, dan cek ulang faktanya. DILARANG mengulang judul yang sudah pernah dibuat. DILARANG membahas kecelakaan/tragedi nyata tertentu; krisis harus umum atau hipotetis, dan dijawab dengan cara sistem kereta mencegah atau menanganinya (jangan menakut-nakuti orang naik kereta).
2. Riset dengan pencarian web: 4-6 fakta NYATA dan mengejutkan (angka, prosedur resmi, alat, aturan keselamatan, fisika) dari sumber tepercaya (operator kereta, kementerian, produsen, jurnal, ensiklopedia, media besar). Perkiraan ditulis "sekitar"/"diperkirakan".
3. Narasi Bahasa Indonesia yang hidup, gaya narator dokumenter yang santai (boleh menyapa penonton sebagai "kamu" yang menumpang atau menonton, tapi BUKAN "kalau kamu jadi masinis"), total 70-100 kata dalam 6-8 adegan, tiap adegan 5-18 kata:
   a. KALIMAT PERTAMA LANGSUNG DI TENGAH KEJADIAN: judul sudah tampil di layar, jadi jangan membuka dengan "Apa yang terjadi jika", pertanyaan, salam, atau perkenalan. Maks 14 kata, konkret, bisa digambar, dengan taruhan nyata (nyawa, waktu, ratusan penumpang, ton baja). Tulis 5 kandidat di "hook_candidates", nilai 1-10 di "hook_scores", lalu WAJIB pakai yang tertinggi. Contoh pola: "KRL melaju 80 km per jam, dan remnya tiba-tiba tidak merespons." / "Tiga ratus lima puluh km per jam, dan seekor sapi berdiri di tengah rel."
   b. Lalu jelaskan KENAPA dan BAGAIMANA dengan fakta nyata, satu rantai sebab-akibat ("Soalnya...", "Ternyata...", "Lalu", "Tapi", "Makanya").
   c. Di tengah satu belokan: fakta yang membalik dugaan penonton.
   d. Tutup dengan fakta paling mengejutkan lalu BERHENTI, tanpa ajakan komentar. {ENDING_RULE}
4. Angka dengan digit format Indonesia (1.435, 350, 1,5); satuan ditulis seperti diucapkan ("km per jam", "meter", "volt", "ton"). Hindari singkatan yang sulit dibaca mesin suara (tulis "kereta rel listrik" atau "KRL" boleh, "Commuter Line" boleh).
5. Video ini animasi 3D real-time di dunia "rel". "world" WAJIB "rel". "hero" adalah masinis yang hanya tampil di shot masinis: {"seragam":"#hex","topi":"masinis"}.
6. Tiap adegan: "text", "latar" (lokasi dari daftar), "shot", "opsi" ({"kereta":..., "gerak":..., "suasana":..., "sistem": hanya untuk shot penjelasan, "penumpang": hanya untuk shot gerbong}), "props" (opsional, maks 3: [{"jenis":...,"di":anchor}]), "potong", "info", "label" (opsional, maks 12 huruf), "cue" (SATU kata yang ada persis di text), "sfx" (satu dari: {SFX}; boleh kosong), "emosi" (nada narator: {EMOSI}; BERGANTI mengikuti alur).
{VISUAL}
{MENU}
8. "seri": SATU dari: {SERIES}.

Balas HANYA JSON:
{"title":"..." (maks 40 huruf, HURUF BESAR tidak wajib: tampil di layar di bawah tulisan "APA YANG TERJADI JIKA", jadi tulis kelanjutannya, contoh "Rem KRL Blong di 80 km/jam"),
 "hook_text":"..." (teks raksasa detik 0-2: maks 4 kata + 1 emoji, contoh "REM BLONG! 😱", "SAPI DI REL 🐄"),
 "yt_title":"..." (maks 70 huruf, jujur dan memancing rasa penasaran, diawali "Apa Jadinya Kalau" atau "Gimana Kalau", diakhiri satu emoji, contoh "Apa Jadinya Kalau Rem KRL Blong di 80 km/jam? 😨"),
 "description":"2-3 kalimat ringkasan menarik",
 "tags":["8-12 tag"],
 "sources":["2-4 URL sumber yang benar-benar kamu pakai"],
 "hook_candidates":["5 kandidat"], "hook_scores":[8,5,9,6,7],
 "seri":"DARURAT DI REL",
 "world":"rel",
 "hero":{"seragam":"#1d3557","topi":"masinis"},
 "scenes":[{"text":"...","latar":"...","shot":"...","opsi":{"kereta":"krl","gerak":"melaju","suasana":"siang"},"props":[],"potong":[{"kata":"...","shot":"..."}],"info":{},"label":"","cue":"...","sfx":"","emosi":"tegang"}]}"""

_CHECKER = """Kamu pemeriksa fakta dan editor naskah YouTube Shorts "Andai Kereta" (apa yang terjadi jika seputar kereta, gaya narator). Kamu menerima naskah JSON.
1. Periksa SETIAP klaim dan angka di narasi, "info", dan "label" dengan pencarian web ke sumber tepercaya; perbaiki yang salah atau berlebihan; samakan angka di info/label dengan narasi.
2. Pastikan: 6-8 adegan, total 70-100 kata; kalimat pertama langsung di tengah kejadian dengan taruhan nyata (maks 14 kata, tidak diawali "Apa yang terjadi jika", pertanyaan, atau perkenalan) dan sama dengan kandidat bernilai tertinggi; satu rantai sebab-akibat dengan satu belokan; penutup berhenti di fakta paling mengejutkan; {ENDING_CHECK}; gaya narator (bukan "kalau kamu jadi masinis"); tidak menyebut kecelakaan/tragedi nyata tertentu; tidak menyalahkan operator/instansi nyata; krisis dijawab dengan cara sistem kereta menanganinya; tiap "cue" dan tiap "potong.kata" ada persis di text adegannya; "hook_text" maks 4 kata + 1 emoji; "title" maks 40 huruf dan menyambung kalimat "APA YANG TERJADI JIKA".
{VISUAL}
{MENU}
3. Pertahankan "emosi" (perbaiki kalau tidak cocok). Jangan mengubah topik atau "world". Perbarui "sources" dengan URL yang kamu pakai.

Periksa juga ATURAN YOUTUBE ini; tulis ulang bagian yang melanggar jadi aman tanpa mengubah topik, dan catat di "issues":
{YT_POLICY}
Balas HANYA JSON: {"issues":["daftar yang kamu perbaiki, kosong kalau tidak ada"],"script":{...naskah lengkap yang sudah diperbaiki, format sama...}}"""


def prompts(ending, menu, yt_policy, sfx, emosi):
    """(writer, checker) for a train script; ending = (rule, check) from produce.ENDINGS."""
    rule, check = ending
    fill = {"{VISUAL}": VISUAL_RULES, "{MENU}": menu, "{SERIES}": "; ".join(f"{k} = {v}" for k, v in SERIES.items()),
            "{SFX}": ", ".join(f"{k} ({v})" for k, v in sfx.items()), "{EMOSI}": ", ".join(emosi), "{YT_POLICY}": yt_policy}
    writer, checker = _WRITER.replace("{ENDING_RULE}", rule), _CHECKER.replace("{ENDING_CHECK}", check)
    for k, v in fill.items():
        writer, checker = writer.replace(k, v), checker.replace(k, v)
    writer = writer.replace("\n\nBalas HANYA JSON:", "\n\n" + yt_policy + "\n\nBalas HANYA JSON:", 1)
    return writer, checker


def research_sys(yt_policy):
    return RESEARCH_SYS.replace("{YT_POLICY}", yt_policy).replace("{SERIES}", "; ".join(f"{k} = {v}" for k, v in SERIES.items()))


DESCRIPTION_TAIL = ("Animasi dan narasi dibuat dengan bantuan AI; fakta dicek dari sumber di atas. Efek suara CC0 (OpenGameArt, "
                    "Kenney).\n\nPunya pertanyaan \"andai kereta...\"? Tulis di komentar, siapa tahu jadi video berikutnya!\n\n"
                    "#AndaiKereta #Kereta #KeretaApi #FaktaKereta #Shorts")
TAGS = ["andai kereta", "kereta api", "fakta kereta", "shorts"]


if __name__ == "__main__":  # self-check: every placeholder filled
    w, c = prompts(("[RULE]", "[CHECK]"), "[MENU]", "[POLICY]", {"whoosh": "x"}, ["tegang"])
    assert "{" + "MENU}" not in w + c and "[RULE]" in w and "[CHECK]" in c and "[MENU]" in w and "[POLICY]" in w + c
    assert "{" + "SERIES}" not in research_sys("[P]") and "[P]" in research_sys("[P]")
    print("ok")
