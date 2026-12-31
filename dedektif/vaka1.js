/* Vaka 1: Kar Köşkü'nde Son Kadeh — tamamen kurgusal bir hikâyedir.
   Kartlar: pub = herkesin TV'de gördüğü kanıt, prv = telefonlara gizlice dağıtılan ipuçları.
   ifade = sorguya alınan şüphelinin 1., 2., 3. sorguda söyledikleri. */
window.VAKA = {
  id: 'kar-koskü',
  baslik: "Kar Köşkü'nde Son Kadeh",
  alt: 'Uludağ · 31 Aralık gecesi',
  giris: [
    'Uludağ\'daki Kar Köşkü\'nde yılbaşı yemeği var. Ev sahibi, otelci <b>Selim Karaca</b> (62), yakınlarını ve iş ortağını köşke davet etti.',
    'Akşam 23:30\'da kar dindi ama yol kapandı. Jandarma ancak sabah gelebilecek.',
    'Gece yarısı herkes salonda kadeh kaldırırken Selim Bey çalışma odasından, yani kütüphaneden hiç çıkmadı.',
    'Saat <b>00:40</b>\'ta karısı Nevin onu kütüphanede ölü buldu. Pencere kırık, oda buz gibiydi.',
    'Jandarma, sabaha kadar soruşturmayı size bıraktı. <b>Katil hâlâ köşkte.</b>',
  ],
  kurban: { ad: 'Selim Karaca', ic: '🎩', ds: '62 yaşında, otel zinciri sahibi. Alkol içmez, kalp hastası; her gün Kardiyolin adlı kalp ilacını kullanır.' },
  mekan: 'Zemin kat: salon, kütüphane (Selim\'in çalışma odası), mutfak, teras (salondan cam kapıyla çıkılır), mahzen (mutfaktan iner). Üst kat: yatak odaları. Ana merdiven salona, arka servis merdiveni mutfağa iner.',
  supheliler: [
    { id: 'nevin', ad: 'Nevin Karaca', ic: '👩‍🦳', rol: 'Selim\'in eşi, 58', ds: 'Soğuk, kontrollü. Gece yarısına kadar odasında telefondaydı.' },
    { id: 'emre', ad: 'Emre Karaca', ic: '🧑‍🦱', rol: 'Selim\'in oğlu, 29', ds: 'Asabi, borç içinde. Akşam babasıyla kavga etti.' },
    { id: 'leyla', ad: 'Dr. Leyla Aksoy', ic: '👩‍⚕️', rol: 'Aile doktoru, 46', ds: 'Selim\'in ilaçlarını o yazıyor. Gece salonda piyano çaldı.' },
    { id: 'kemal', ad: 'Kemal Usta', ic: '👨‍🍳', rol: 'Köşkün kâhyası ve aşçısı, 67', ds: 'Otuz yıldır bu evde. Gece yarısı çayını o demledi.' },
    { id: 'defne', ad: 'Defne Tan', ic: '👩‍💼', rol: 'İş ortağı, 34', ds: 'Selim\'in danışmanlık şirketi ortağı. Hırslı ve çok kibar.' },
    { id: 'burak', ad: 'Burak Şen', ic: '📸', rol: 'Gazeteci, eski dost, 41', ds: 'Selim hakkında izinsiz bir kitap yazıyor. Bütün gece fotoğraf çekti.' },
  ],
  bolumler: [
    { baslik: 'Olay Yeri', ds: 'Kütüphaneyi ve köşkü inceliyorsunuz.',
      pub: [
        { ic: '🩸', t: 'Ceset', x: 'Selim Bey kütüphanede, masasının yanında yerde yatıyor. Başının arkasında bir darbe izi var. Yanında yerde ağır, bronz bir şamdan duruyor.' },
        { ic: '🪟', t: 'Kırık pencere', x: 'Kütüphanenin bahçeye bakan penceresi kırık. Cam kırıkları <b>dışarıda</b>, karın üstünde. Kar 23:30\'da dindi ama pencerenin altındaki karda <b>hiç ayak izi yok</b>.' },
        { ic: '☕', t: 'Masa ve şömine', x: 'Masada boş bir çay fincanı var. Şömine sönmüş, içinde yarısı yanmış kâğıtlar duruyor. Selim Bey\'in telefonu cebinde.' },
      ],
      prv: [
        { ic: '🔍', t: 'Şamdan', x: 'Şamdanda Emre\'nin parmak izleri var. Ama tutulacak yerdeki gövde silinmiş gibi; orada net bir iz yok.' },
        { ic: '🗣️', t: 'Kemal\'in hatırladığı', x: 'Saat 21:00\'de şamdanları yemek masasına Emre taşıdı, Kemal istemişti. 22:00\'de şamdanlardan birini Selim Bey için kütüphaneye Kemal götürdü.' },
        { ic: '👂', t: 'Kavga', x: 'Kemal 22:30\'da kütüphaneden Selim Bey\'in bağırdığını duydu: "Sana tek kuruş daha vermem, Emre!"' },
        { ic: '📁', t: 'Kırmızı dosya', x: 'Emre, 22:30\'daki kavgada babasının masasında kırmızı bir dosya gördü. Üstünde büyük harflerle <b>TAN</b> yazıyordu. Şimdi masada böyle bir dosya yok.' },
        { ic: '🔥', t: 'Yanmış kâğıt', x: 'Şöminedeki bir kâğıt parçasında şu okunuyor: "…sahte faturalar, toplam 4,2 mil…"' },
        { ic: '👣', t: 'Teras', x: 'Terastaki karda yalnızca tek bir kişinin bot izleri ve 5 izmarit var. İzler Emre\'nin botlarına uyuyor ve teras korkuluğunda bitiyor; kütüphane penceresine doğru hiç gitmiyor.' },
        { ic: '🪟', t: 'Pencere çerçevesi', x: 'Çerçevede kalan sivri cam parçaları dışarıya doğru eğilmiş. Cam içeriden dışarıya doğru kırılmış.' },
        { ic: '🫖', t: 'Gece yarısı çayı', x: 'Kemal: "Selim Bey alkol içmez. Ona ıhlamur demledim, 23:40\'ta tepsiyi mutfakta bırakıp mahzene şampanya almaya indim. 23:52\'de döndüm, 23:53\'te çayı kütüphaneye götürdüm. Selim Bey sağdı, \'Gece yarısı gelirim\' dedi."' },
        { ic: '✉️', t: 'Kemal\'in mektubu', x: 'Kemal\'in cebinde, Selim Bey\'in imzasıyla bir mektup var: "Otuz yıllık hizmetin için teşekkürler. 1 Şubat itibarıyla görevine son verilmiştir."' },
        { ic: '⚖️', t: 'Nevin\'in avukatı', x: 'Nevin\'in odasında, boşanma avukatından gelen bir e-postanın çıktısı var: "Selim Bey boşanma davasını Ocak\'ta açacak. Evlilik sözleşmesine göre payınız çok düşük kalır."' },
      ],
    },
    { baslik: 'Otopsi ve Kayıtlar', ds: 'Jandarma doktoru görüntülü bağlantıyla ön inceleme yaptı.',
      pub: [
        { ic: '🧪', t: 'Ön otopsi', x: 'Başındaki darbe <b>ölümden sonra</b> vurulmuş; neredeyse hiç kanama yok. Asıl ölüm sebebi: kalp ilacı <b>Kardiyolin\'in çok yüksek dozu</b>. Fincanın dibinde ilaç kalıntısı var. Bu doz 5 ile 20 dakika içinde öldürür. Ölüm saati: <b>23:55 ile 00:15 arası</b>.' },
        { ic: '📷', t: 'Burak\'ın fotoğrafları', x: '00:00 ve 00:10\'da çekilmiş iki fotoğrafta salonda Nevin, Emre, Leyla, Kemal ve Defne var. Fotoğrafları Burak çekiyor. 23:58\'den 00:20\'ye kadar salondan kimse ayrılmadı.' },
      ],
      prv: [
        { ic: '🗑️', t: 'Boş şişe', x: 'Mutfak çöpünde boş bir Kardiyolin şişesi bulundu. Kemal\'e göre şişe dün yeni açılmıştı, neredeyse doluydu.' },
        { ic: '💼', t: 'Doktorun çantası', x: 'Leyla\'nın çantasında Kardiyolin numuneleri var, kutudan bir şişe eksik. Leyla: "Eksik şişeyi dün Kemal Usta\'ya verdim, Selim\'in yeni şişesi oydu." Kemal bunu doğruluyor.' },
        { ic: '🍳', t: 'İlacın yeri', x: 'Kemal: "Selim Bey\'in ilacını mutfakta baharat dolabında saklarım. Bu sabah kahvaltıda Defne Hanım ilacı nereye koyduğumu gördü. \'Babam da kullanıyor, kaç damla veriyorsunuz?\' diye sordu."' },
        { ic: '🎥', t: 'Mahzen kamerası', x: 'Değerli şaraplar için mahzende kamera var. Kayıtta Kemal 23:41\'den 23:51\'e kadar mahzende görünüyor, bir an bile çıkmıyor.' },
        { ic: '🎹', t: 'Piyano videosu', x: 'Burak\'ın telefonunda 23:38\'den 23:51\'e kadar kesintisiz bir video var: Leyla salonda piyano çalıyor. Videoyu Burak çekiyor, arada konuşması duyuluyor.' },
        { ic: '👀', t: 'Piyanodan görünen', x: 'Leyla: "Piyano terasa açılan cam kapıya bakıyor. Emre 23:35\'ten 23:50\'ye kadar terasta sigara içiyordu, hep gözümün önündeydi."' },
        { ic: '📱', t: 'Nevin\'in araması', x: 'Nevin\'in telefonu: kız kardeşiyle 23:36\'dan 00:01\'e kadar görüntülü arama. Kardeşi: "Bütün konuşma boyunca odasındaydı, arkasındaki aynayı ve yatağı görüyordum."' },
        { ic: '🪜', t: 'Merdivenden gelen ses', x: 'Nevin: "Telefondayken arka servis merdiveni gıcırdadı. 23:45 gibi biri aşağı indi, 23:50 gibi geri çıktı. O merdiven mutfağa iner." O saatte üst katta, odasında olduğunu söyleyen iki kişi var: Nevin ve Defne.' },
        { ic: '💬', t: 'Son mesaj', x: 'Selim Bey\'in telefonundan 23:56\'da avukatına giden mesaj: "2 Ocak\'ta savcılığa gidiyoruz. D. dosyası tamam, bütün kanıtlar kırmızı dosyada."' },
        { ic: '💸', t: 'Emre\'nin borcu', x: 'Emre\'nin telefonunda bir tefeciden mesaj: "800 bin. 10 Ocak\'a kadar. Yoksa biliyorsun." Miras ise ancak aylar sonra eline geçebilir.' },
      ],
    },
    { baslik: 'Son İzler', ds: 'Gece ilerliyor. Köşkün sırları ortaya çıkıyor.',
      pub: [
        { ic: '🌡️', t: 'Termostat kaydı', x: 'Kütüphanenin akıllı termostatı: 23:00\'dan 00:21\'e kadar oda sabit 23°C. <b>00:22</b>\'de sıcaklık birden düşmeye başlıyor; 00:40\'ta 9°C.' },
        { ic: '📷', t: '00:20 fotoğrafı', x: 'Burak\'ın 00:20\'de çektiği fotoğrafta salonda herkes var, <b>Defne hariç</b>. Defne 00:20\'de "Selim Bey\'i çağırayım" deyip tek başına kütüphaneye gitti, 00:26\'da döndü.' },
      ],
      prv: [
        { ic: '🧤', t: 'Defne\'nin çöp kutusu', x: 'Defne\'nin odasındaki çöpte beyaz saten abiye eldivenler var. Parmak uçları isli, birinin dikişine minik bir cam kırığı takılmış.' },
        { ic: '🌸', t: 'Koku', x: 'Kemal: "23:52\'de mahzenden mutfağa döndüğümde yasemin kokusu vardı. Bu evde yasemin parfümü sürenler... bir tek Defne Hanım."' },
        { ic: '🧾', t: 'Muhasebe e-postası', x: 'Selim Bey\'in bilgisayarında muhasebeciden e-posta: "Tan Danışmanlık\'a ödenen 4,2 milyon TL\'lik faturaların karşılığında hiçbir hizmet yok. İmzalar da sahte görünüyor."' },
        { ic: '🪵', t: 'Şömine maşası', x: 'Kütüphane şöminesinin maşasında taze is var. Biri kâğıtları maşayla ateşin içine itmiş. Kemal şömineyi 23:53\'te yakmıştı.' },
        { ic: '📖', t: 'Burak\'ın kitabı', x: 'Burak\'ın çantasında kitap taslağı ve Selim Bey\'in avukatından mektup: "Kitap yayımlanırsa size dava açılacaktır." Burak: "Dava beni zengin ederdi, satışları uçururdu."' },
        { ic: '🏥', t: 'Leyla\'nın kliniği', x: 'Leyla\'nın kliniği için Selim Bey 2 milyon TL yatırım sözü vermiş, geçen hafta vazgeçmiş. Leyla: "Kırıldım ama başka yatırımcı buldum bile." Telefonunda yeni yatırımcıyla anlaşma var.' },
        { ic: '👗', t: 'Kıyafet', x: 'Defne 23:58\'de salona yeni bir kırmızı elbiseyle geldi. Akşam yemeğinde beyaz eldivenleri vardı; salonda gece yarısı fotoğraflarında elleri çıplak.' },
        { ic: '🗝️', t: 'Kemal\'in gözlemi', x: 'Kemal: "00:26\'da Defne Hanım kütüphaneden döndüğünde kapıyı arkasından kapattı ve \'Rahatsız etmeyin, çok önemli bir şey yazıyor\' dedi. Selim Bey hiç öyle demezdi."' },
      ],
    },
  ],
  // her şüphelinin sorguda söyledikleri (kaçıncı kez sorgulandığına göre)
  ifade: {
    nevin: [
      'Evet, boşanacaktık. Bunu saklamayacağım. Ama otuz yılı bir gecede silip onu öldürecek kadar aptal değilim. 23:36\'dan gece yarısına kadar odamda kız kardeşimle görüntülü konuştum.',
      'Telefondayken servis merdiveni gıcırdadı, iki kez. Önce biri indi, birkaç dakika sonra çıktı. O merdiveni Kemal kullanır ama Kemal mahzendeydi, değil mi?',
      '00:40\'ta onu çağırmaya gittim. Kapıyı açınca içerisi buz gibiydi. Defne yirmi dakika önce "Çalışıyor" demişti. Yirmi dakikada oda nasıl bu kadar soğur?',
    ],
    emre: [
      'Kavga ettik, evet. Para istedim, vermedi. Ama ben 23:35\'ten 23:50\'ye kadar terastaydım, sigara içiyordum. Leyla teyze beni camdan görüyordu.',
      'Şamdanı ben taşıdım, akşam dokuzda! Kemal Usta istedi. Parmak izim olacak tabii. Ben vursam silmez miydim?',
      'Babamın masasında kırmızı bir dosya vardı, üstünde TAN yazıyordu. Defne ile ilgili bir şeyi araştırıyordu. Kavgada bana "Bu evde benden çalan tek kişi sen değilsin" dedi.',
    ],
    leyla: [
      'Selim\'in kalbi zayıftı ama durumu stabildi. Kardiyolin\'i ben yazıyorum. Dün yeni şişeyi Kemal\'e verdim. O kadar dozun kazara alınması imkânsız.',
      '23:38\'den sonra piyano çaldım; Burak beni çekiyordu. Kliniğe yatırımdan vazgeçmesi beni üzdü ama yeni yatırımcım var. Ölmesinden kazancım yok.',
      'Darbe ölümden sonra vurulmuş, bunu bir doktor hemen anlar. Biri bunu hırsızlık gibi göstermek istemiş. Zehri bilen ama otopsiyi bilmeyen biri.',
    ],
    kemal: [
      'Otuz yıl bu eve hizmet ettim, evet beni kovdu. Ama ben onun ekmeğini yedim. Çayı 23:40\'ta demleyip mahzene indim. Mahzende kamera var, bakın.',
      'İlacı baharat dolabında tutarım. Bu sabah Defne Hanım nereye koyduğumu gördü, kaç damla verdiğimi sordu. "Babam da kullanıyor" dedi.',
      '23:52\'de mutfağa döndüğümde yasemin kokusu vardı. Defne Hanım\'ın parfümü. 00:26\'da da kütüphane kapısını kapatıp "Rahatsız etmeyin" dedi. Selim Bey kapısını hiç kapatmazdı.',
    ],
    defne: [
      'Selim Bey benim akıl hocamdı. Neden ona zarar vereyim? 23:35\'ten 23:58\'e kadar odamda kıyafet değiştirdim. Kimseyle görüşmedim, yalnızdım.',
      '00:20\'de onu çağırmaya gittim. Masasında yazıyordu, "On dakikaya geliyorum" dedi. Ben de salona döndüm. Pencere kırık değildi, eminim.',
      'Dosya mı? Hangi dosya? Şirket hesapları her zaman düzgündü. Eldivenlerimi... sıkıyordu, çıkarıp attım. Bunun neyi kanıtladığını anlamıyorum.',
    ],
    burak: [
      'Kitabım onu çok kızdırdı, dava açacaktı. Açsın! Dava kitabı satar. Ölmesi bana yaramaz. 23:38\'den 23:51\'e kadar Leyla\'yı çektim, video bende.',
      'Bütün gece fotoğraf çektim. 00:00 ve 00:10\'da herkes salondaydı. 00:20\'de toplu fotoğraf çekerken Defne yoktu, "Selim Bey\'i çağırayım" demişti.',
      'Selim bana geçen hafta bir şey söylemişti: "Ortaklarımdan biri beni soyuyor, kanıtları topladım." Kitabıma koymak istemiştim. Hangi ortak olduğunu söylemedi.',
    ],
  },
  sorular: [
    { k: 'katil', t: 'Katil kim?', p: 3, sec: 'supheli', dogru: 'defne' },
    { k: 'nasil', t: 'Selim Bey nasıl öldü?', p: 1, dogru: 1, sec: [
      'Şamdanla başına vurularak', 'Çayına kalp ilacı (Kardiyolin) katılarak', 'Pencereden giren bir hırsız tarafından', 'Şampanyasına zehir katılarak'] },
    { k: 'neden', t: 'Katilin sebebi neydi?', p: 1, dogru: 2, sec: [
      'Mirasa konmak', 'Boşanmadan önce davranmak', 'Zimmetinin (sahte faturalar) ortaya çıkmasını önlemek', 'İşten kovulmanın intikamı', 'Kitabına açılacak davayı önlemek', 'Kliniğe yatırımdan vazgeçilmesi'] },
    { k: 'cam', t: 'Bonus: Pencere ne zaman kırıldı?', p: 1, dogru: 2, sec: ['23:30\'dan önce', '23:45 civarı', '00:22 civarı', '00:40\'ta'] },
  ],
  cozum: [
    { ic: '🪟', t: 'Hırsız yoktu', x: 'Kar 23:30\'da dindi ama pencerenin altında ayak izi yok. Camlar dışarı düşmüş, çerçevedeki parçalar dışa eğik. Cam içeriden kırıldı. Hırsızlık sahneydi; katil evin içindeydi.' },
    { ic: '🧪', t: 'Şamdan değil, çay', x: 'Darbe ölümden sonra vurulmuş. Selim Bey çayına katılan yüksek doz Kardiyolin ile öldü. Şamdandaki Emre izleri akşam 21:00\'den kalma; katil şamdanı eldivenle tuttu.' },
    { ic: '⏱️', t: 'Zehir ne zaman kondu?', x: 'Çay 23:40\'tan 23:52\'ye kadar mutfakta sahipsiz kaldı. 23:53\'te Selim sağdı, 23:58\'den sonra herkes salondaydı. Demek ki zehir 23:40-23:52 arasında, mutfakta kondu.' },
    { ic: '✅', t: 'Kim temize çıkıyor?', x: 'Kemal mahzen kamerasında (23:41-23:51). Leyla piyano videosunda, Burak da videoyu çekiyor (23:38-23:51). Emre terasta, Leyla\'nın gözü önünde (23:35-23:50). Nevin görüntülü aramada, odasında (23:36-00:01).' },
    { ic: '🪜', t: 'Geriye tek kişi kalıyor', x: 'Servis merdiveninden 23:45\'te biri mutfağa indi, 23:50\'de çıktı. Üst katta alibisi olmayan tek kişi Defne. Mutfakta yasemin kokusu vardı ve ilacın yerini o sabah Kemal\'den öğrenmişti.' },
    { ic: '🌡️', t: '00:22: sahneleme', x: 'Ölüm en geç 00:15. Defne 00:20-00:26 arası kütüphanede yalnızdı ve "Çalışıyordu" diye yalan söyledi. Termostat camın 00:22\'de kırıldığını gösteriyor. O sırada kırmızı dosyayı maşayla ateşe itti, cesede şamdanla vurdu, camı kırdı.' },
    { ic: '🧤', t: 'Eldivenler', x: 'Defne\'nin attığı beyaz eldivenlerin parmak uçları şömine isiyle kararmış, dikişinde cam kırığı var. Gece yarısı fotoğraflarında elleri çıplaktı.' },
    { ic: '💸', t: 'Sebep: 4,2 milyon', x: 'Defne, Tan Danışmanlık üzerinden sahte faturalarla 4,2 milyon TL zimmetine geçirmişti. Selim 2 Ocak\'ta kırmızı dosyayla savcılığa gidecekti. Katil: <b>Defne Tan</b>.' },
  ],
};
