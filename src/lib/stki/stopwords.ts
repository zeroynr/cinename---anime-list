/**
 * Bilingual Stopwords Collection (English + Indonesian)
 * Essential component of the STKI (Sistem Temu Kembali Informasi) preprocessing pipeline.
 */

export const STOPWORDS_EN = new Set([
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
    "any", "are", "aren't", "as", "at", "be", "because", "been", "before", "being",
    "below", "between", "both", "but", "by", "can", "cannot", "could", "couldn't",
    "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down", "during",
    "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't",
    "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her", "here",
    "here's", "hers", "herself", "him", "himself", "his", "how", "how's", "i",
    "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it", "it's",
    "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself",
    "no", "nor", "not", "of", "off", "on", "once", "only", "or", "other", "ought",
    "our", "ours", "ourselves", "out", "over", "own", "same", "shan't", "she",
    "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such",
    "than", "that", "that's", "the", "their", "theirs", "them", "themselves",
    "then", "there", "there's", "these", "they", "they'd", "they'll", "they're",
    "they've", "this", "those", "through", "to", "too", "under", "until", "up",
    "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were",
    "weren't", "what", "what's", "when", "when's", "where", "where's", "which",
    "while", "who", "who's", "whom", "why", "why's", "with", "won't", "would",
    "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your", "yours",
    "yourself", "yourselves", "also", "one", "two", "see", "get", "like"
]);

export const STOPWORDS_ID = new Set([
    "ada", "adalah", "adanya", "adapun", "agak", "agar", "akan", "akankah", "akhir",
    "akhiri", "akhirnya", "aku", "akulah", "amat", "amatlah", "anda", "andalah",
    "antar", "antara", "antaranya", "apa", "apaan", "apabila", "apakah", "apalagi",
    "apatah", "artinya", "asal", "asalkan", "atas", "atau", "ataukah", "ataupun",
    "awal", "awalnya", "bagai", "bagaikan", "bagaimana", "bagaimanakah", "bagaimanapun",
    "bagi", "bahkan", "bahwa", "bahwasanya", "baik", "banyak", "banyaknya", "beberapa",
    "begini", "begitu", "belakang", "belakangan", "belum", "belumlah", "benar",
    "berada", "berakhir", "berapa", "berapalah", "berapapun", "berarti", "berawal",
    "berbagai", "berdatangan", "beri", "berikan", "berikut", "berikutnya", "berjumlah",
    "berkata", "berkenaan", "berlainan", "berlalu", "berlangsung", "berlebihan",
    "bermaksud", "bermula", "bersama", "bersama-sama", "bertanya", "berujar", "berupa",
    "besar", "betul", "biasa", "biasanya", "bila", "bilakah", "bisa", "bisakah",
    "boleh", "bolehkah", "bolehlah", "buat", "bukan", "bukankah", "bukanlah", "cuma",
    "dahulu", "dalam", "dan", "dapat", "dari", "daripada", "dekat", "demi", "demikian",
    "demikianlah", "dengan", "depan", "di", "dia", "diantara", "diantaranya", "diberi",
    "diberikan", "dibuat", "didapat", "digunakan", "diingat", "diinginkan", "dikatakan",
    "dikerjakan", "diketahui", "dilakukan", "dilihat", "dimaksud", "dimaksudkan",
    "dimulai", "dipastikan", "diperlukan", "diri", "dirinya", "disebut", "disebutkan",
    "disini", "ditambahkan", "diterima", "ditunjukkan", "dong", "dua", "dulu",
    "empat", "enggak", "entah", "hal", "hampir", "hanya", "hanyalah", "harus",
    "harusnya", "ia", "ialah", "ikut", "ingat", "ingin", "ini", "inikah", "inilah",
    "itu", "itukah", "itulah", "jadi", "jadilah", "jadinya", "jangan", "janganlah",
    "jauh", "jika", "jikalau", "juga", "jumlah", "justru", "kala", "kalau",
    "kalian", "kami", "kamilah", "kamu", "kamulah", "kan", "kapan", "kapanpun",
    "karena", "karenanya", "kata", "katakan", "katanya", "ke", "keadaan", "kebetulan",
    "kedua", "keduanya", "kembali", "kemudian", "kenapa", "kepada", "kepadanya",
    "ketika", "khususnya", "kini", "kira", "kira-kira", "kita", "kitalah", "kurang",
    "lagi", "lagian", "lah", "lain", "lainnya", "lalu", "lama", "lanjut", "lebih",
    "lewat", "maka", "makanya", "makin", "malah", "mampu", "mana", "manakala",
    "masih", "masing", "masing-masing", "mau", "maupun", "melainkan", "melakukan",
    "melalui", "melihat", "memang", "memberi", "memberikan", "membuat", "memerlukan",
    "meminta", "mempunyai", "memulai", "mendapat", "mendapatkan", "menjadi", "menjawab",
    "menjelaskan", "menurut", "menyatakan", "menyebutkan", "merasa", "mereka",
    "merupakan", "meski", "meskipun", "minta", "mirip", "misal", "misalnya", "mula",
    "mulai", "mungkin", "nah", "namun", "nanti", "nantinya", "nyata", "oleh",
    "olehnya", "pada", "padahal", "padanya", "paling", "panjang", "pantas", "para",
    "pasti", "pastilah", "penting", "perlu", "pernah", "pertama", "pihak", "pula",
    "pun", "punya", "rasa", "rasanya", "saat", "saatnya", "saja", "sajalah",
    "saling", "sama", "sama-sama", "sambil", "sampai", "sana", "sangat", "satu",
    "saya", "sayalah", "sebab", "sebagai", "sebagaimana", "sebagian", "sebaik",
    "sebaiknya", "sebaliknya", "sebanyak", "sebelum", "sebelumnya", "sebenarnya",
    "sebuah", "secara", "sedang", "sedangkan", "sedikit", "segala", "segera",
    "seharusnya", "sehingga", "sejak", "sekali", "sekaligus", "sekarang", "sekitar",
    "selain", "selalu", "selama", "selamanya", "selanjutnya", "seluruh", "semakin",
    "sementara", "semua", "semuanya", "semula", "sendiri", "seolah", "seorang",
    "seperti", "sering", "serta", "sesaat", "seseorang", "sesuatu", "sesudah",
    "setelah", "setiap", "siapa", "siapakah", "sini", "suatu", "sudah", "sudahkah",
    "supaya", "tadi", "tahu", "tahun", "tak", "tampak", "tanpa", "tanya", "tapi",
    "telah", "tempat", "tentang", "tentu", "tentunya", "tepat", "terakhir", "terdapat",
    "terhadap", "terjadi", "terlalu", "terlihat", "termasuk", "ternyata", "tersebut",
    "terus", "terutama", "tetap", "tetapi", "tiap", "tidak", "tidakkah", "tidaklah",
    "waktu", "walau", "walaupun", "yaitu", "yakin", "yakni", "yang"
]);

export function isStopword(token: string): boolean {
    const t = token.toLowerCase();
    return STOPWORDS_EN.has(t) || STOPWORDS_ID.has(t);
}
