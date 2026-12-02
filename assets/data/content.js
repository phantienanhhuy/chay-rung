/* ==========================================================================
   Kho dữ liệu chuẩn hóa của website "Tìm hiểu cháy rừng và cách phòng tránh"
   Nhóm STEM Công nghệ 12 — Trường Phổ thông Năng khiếu (ĐHQG-HCM)
   Lưu ý: Dùng namespace toàn cục window.ChayRung (không dùng ES6 module)
   để website hoạt động mượt cả khi mở trực tiếp bằng file:// lẫn GitHub Pages.
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};

  // 1. Bảng thuật ngữ (16 thuật ngữ chuẩn hóa, sắp theo bảng chữ cái tiếng Việt)
  var GLOSSARY = [
    {
      id: 'cap-du-bao-chay-rung',
      term: 'Cấp dự báo cháy rừng',
      definition: 'Hệ thống 5 mức cảnh báo (từ Cấp I – Thấp đến Cấp V – Cực kỳ nguy hiểm) do cơ quan Kiểm lâm sử dụng tại Việt Nam theo Nghị định 156/2018/NĐ-CP, dựa trên chỉ số khí tượng tổng hợp như chỉ số Nesterov.',
      example: 'Ví dụ: Khi chỉ số Nesterov vượt 10.000, địa phương chuyển sang Cấp V và nghiêm cấm dùng lửa trong rừng.'
    },
    {
      id: 'chay-mat-dat',
      term: 'Cháy mặt đất',
      definition: 'Đám cháy lan truyền trên lớp vật liệu sát mặt đất như cỏ khô, lá rụng, cành nhỏ và cây bụi thấp.',
      example: 'Ví dụ: Lửa cháy dọc lớp lá thông khô dưới tán rừng nhưng chưa chạm tới ngọn cây cao.'
    },
    {
      id: 'chay-ngam',
      term: 'Cháy ngầm',
      definition: 'Kiểu cháy âm ỉ không ngọn lửa lớn xảy ra bên dưới mặt đất trong lớp mùn dày hoặc đất than bùn; khó phát hiện và có thể âm ỉ kéo dài nhiều ngày.',
      example: 'Ví dụ: Lớp thảm mục hoặc đất than bùn khô kiệt tiếp tục cháy ngầm dù mặt đất trông như đã tắt.'
    },
    {
      id: 'chay-tan',
      term: 'Cháy tán',
      definition: 'Đám cháy lan trực tiếp từ tán cây này sang tán cây khác ở tầng trên cao; có tốc độ lan rất nhanh, tỏa nhiệt lớn và cực kỳ khó dập tắt.',
      example: 'Ví dụ: Khi lửa mặt đất gặp thang nhiên liệu hoặc gió mạnh, ngọn lửa bốc thẳng lên ngọn thông và lan xuyên tán.'
    },
    {
      id: 'do-am-khong-khi',
      term: 'Độ ẩm không khí',
      definition: 'Tỉ lệ lượng hơi nước đang có trong không khí so với lượng hơi nước tối đa mà không khí có thể giữ ở cùng nhiệt độ (đơn vị %). Đây là yếu tố môi trường bên ngoài, khác với lượng nước bên trong lá cây.',
      example: 'Ví dụ: Độ ẩm không khí giảm xuống dưới 30% làm không khí rất hanh khô, hút ẩm từ lớp lá rụng.'
    },
    {
      id: 'do-am-vat-lieu',
      term: 'Độ ẩm vật liệu',
      definition: 'Hàm lượng nước thực tế chứa bên trong bản thân lá, cỏ hoặc cành gỗ (tính theo % khối lượng khô). Độ ẩm vật liệu quyết định trực tiếp việc vật liệu dễ hay khó bắt lửa.',
      example: 'Ví dụ: Sau một cơn mưa ngắn, không khí đã hửng nắng nhưng lớp lá dày dưới tán vẫn còn ẩm và khó cháy ngay.'
    },
    {
      id: 'dot-truoc-co-kiem-soat',
      term: 'Đốt trước có kiểm soát',
      definition: 'Kỹ thuật lâm nghiệp chủ động đốt bớt thực bì và vật liệu dễ cháy dưới tán trong điều kiện thời tiết an toàn, có lực lượng trực canh nhằm giảm nguy cơ cháy lớn ngoài tầm kiểm soát.',
      example: 'Ví dụ: Đốt giảm vật liệu dưới tán rừng trồng vào đầu mùa khô khi gió nhẹ và độ ẩm còn cao.'
    },
    {
      id: 'duong-bang-can-lua',
      term: 'Đường băng cản lửa',
      definition: 'Dải đất trống được dọn sạch vật liệu cháy (cỏ, lá, cây bụi) hoặc trồng băng cây xanh khó cháy nhằm cắt đứt tính liên tục của nhiên liệu và ngăn lửa lan sang khu rừng kế cận.',
      example: 'Ví dụ: Tạo dải trắng rộng giữa các lô rừng thông hoặc quanh rìa rừng giáp nương rẫy.'
    },
    {
      id: 'nhua-tinh-dau-de-chay',
      term: 'Nhựa / tinh dầu dễ cháy',
      definition: 'Các hợp chất hữu cơ bay hơi (như nhựa thông hoặc tinh dầu lá bạch đàn) chứa trong mô thực vật; khi gặp nhiệt cao chúng hóa hơi nhanh và làm ngọn lửa bùng mạnh hơn.',
      example: 'Ví dụ: Lá bạch đàn và lá thông khô thường cháy bùng dữ dội hơn nhiều loài cây lá rộng không chứa tinh dầu.'
    },
    {
      id: 'tam-giac-chay',
      term: 'Tam giác cháy',
      definition: 'Mô hình 3 điều kiện tối thiểu để sự cháy xảy ra và duy trì: Nhiên liệu (vật liệu cháy), Nguồn nhiệt (mồi lửa) và Oxy (không khí). Thiếu một trong ba cạnh, lửa sẽ tắt.',
      example: 'Ví dụ: Tạo đường băng cản lửa là cách loại bỏ cạnh Nhiên liệu khỏi tam giác cháy.'
    },
    {
      id: 'tam-giac-hanh-vi-chay',
      term: 'Tam giác hành vi cháy',
      definition: 'Mô hình 3 yếu tố quyết định tốc độ lan, cường độ và hướng đi của đám cháy rừng sau khi đã bùng phát: Nhiên liệu – Thời tiết – Địa hình.',
      example: 'Ví dụ: Gió mạnh (Thời tiết) kết hợp dốc đứng (Địa hình) và cỏ khô dày (Nhiên liệu) khiến lửa lan cực nhanh.'
    },
    {
      id: 'tham-muc',
      term: 'Thảm mục',
      definition: 'Lớp lá rụng, vỏ cây, cành khô và xác thực vật tích tụ trên bề mặt đất rừng ở nhiều mức độ phân hủy khác nhau; là nguồn nhiên liệu chính của cháy mặt đất.',
      example: 'Ví dụ: Dưới tán rừng thông lâu năm, thảm mục lá kim thường dày và xốp, rất thoáng khí.'
    },
    {
      id: 'thang-nhien-lieu',
      term: 'Thang nhiên liệu',
      definition: 'Lớp thực vật nằm ở khoảng giữa mặt đất và tán cây cao (gồm cây bụi cao, cây non, cành khô mọc thấp, dây leo hoặc dải vỏ bong treo lơ lửng) đóng vai trò "bắc thang" đưa lửa mặt đất lên cháy tán.',
      example: 'Ví dụ: Tỉa bỏ cành khô thấp dưới 2 mét là biện pháp trực tiếp cắt đứt thang nhiên liệu.'
    },
    {
      id: 'thuc-bi',
      term: 'Thực bì',
      definition: 'Toàn bộ thảm thực vật tầng thấp mọc dưới tán rừng hoặc trên đất trống như cỏ dại, lau lách, cây bụi, dây leo và dương xỉ.',
      example: 'Ví dụ: Vào mùa khô, lớp thực bì cỏ tranh chết khô trở thành mồi bắt lửa cực nhạy.'
    },
    {
      id: 'thoi-gian-tre-do-am',
      term: 'Thời gian trễ độ ẩm (fuel timelag)',
      definition: 'Khoảng thời gian đặc trưng để vật liệu cháy chết đạt khoảng 63% mức cân bằng mới khi độ ẩm môi trường thay đổi; phụ thuộc chủ yếu vào đường kính vật liệu (1 giờ, 10 giờ, 100 giờ, 1000 giờ theo NWCG).',
      example: 'Ví dụ: Cỏ khô và lá kim (nhóm 1 giờ, đường kính < 0,6 cm) khô rất nhanh chỉ sau vài giờ nắng gió.'
    },
    {
      id: 'vat-lieu-chay',
      term: 'Vật liệu cháy',
      definition: 'Mọi thành phần thực vật sống hoặc chết có thể tham gia quá trình cháy trong rừng, bao gồm cỏ, lá rụng, thảm mục, cành khô, vỏ cây, cây bụi và tán lá trên cao.',
      example: 'Ví dụ: Dọn bớt vật liệu cháy dễ bén lửa quanh khu dân cư ven rừng giúp giảm nguy cơ cháy lan.'
    }
  ];

  // 2. Dữ liệu bảng so sánh 3 loài cây x 3 tiêu chí (dùng cho trang Cây và vật liệu cháy)
  var TREE_CRITERIA = [
    {
      id: 'loai-vat-lieu',
      criterion: 'Loại vật liệu dưới tán',
      why: 'Giúp nhận biết ở mặt đất có gì có thể tham gia cháy, chẳng hạn lá rụng, vỏ bong, cành rụng hoặc cỏ bụi.',
      thong: 'Lớp lá kim rụng dày, xốp và lâu phân hủy; cành nhỏ, nón thông khô và nhựa tiết ra từ thân/cành gãy.',
      bachDan: 'Lá khô rụng dạng dải hẹp, rất nhiều vỏ cây bong thành dải dài treo trên thân hoặc rơi thành đống, kèm cành khô.',
      keo: 'Lá giả (phyllode) bản dẹt rụng tạo lớp phủ tương đối xốp; thường phát triển thêm cỏ và cây bụi ưa sáng ở nơi tán thưa.'
    },
    {
      id: 'do-kho',
      criterion: 'Độ khô của vật liệu',
      why: 'Giúp giải thích vì sao cùng một loại lá hoặc cành có thể bắt cháy khác nhau rõ rệt khi khô và khi ẩm.',
      thong: 'Lá kim mảnh (nhóm 1 giờ) mất nước rất nhanh dưới nắng gió; nhựa thông giúp vật liệu duy trì tính dễ cháy ngay cả khi độ ẩm vừa phải.',
      bachDan: 'Lá mỏng và dải vỏ khô tách rời thân nên thoát ẩm nhanh; tinh dầu trong lá dễ bay hơi làm lửa bén mạnh khi lớp phủ khô kiệt.',
      keo: 'Lá rụng có lớp biểu bì giữ ẩm nhỉnh hơn lá kim ở tầng sát đất, nhưng vào đỉnh mùa khô cả lá rụng và cỏ dại đều mất ẩm nhanh.'
    },
    {
      id: 'lien-tuc',
      criterion: 'Mức độ liên tục của lớp phủ',
      why: 'Giúp giải thích sự khác nhau giữa các cụm vật liệu nằm rời nhau và một lớp phủ liền mạch khi lửa lan trên mặt đất.',
      thong: 'Thảm lá kim thường tạo thành thảm dày liền mạch phủ kín mặt đất; nếu không tỉa cành thấp, cành khô tạo cầu nối liên tục lên tán.',
      bachDan: 'Vỏ bong treo dọc thân hoạt động như dây dẫn lửa thẳng đứng; mặt đất phủ hỗn hợp vỏ – lá – cỏ tạo độ liên tục từ trung bình đến cao.',
      keo: 'Rừng keo trồng mật độ dày có tầng lá phủ liên tục, còn lô rừng tỉa thưa hoặc giáp rìa thường xen kẽ cụm cỏ bụi nên độ liên tục thay đổi theo mức chăm sóc.'
    }
  ];

  // 3. Checklist phòng cháy (2 tab, mỗi tab 8 mục cụ thể)
  var CHECKLIST = {
    resident: {
      id: 'resident',
      title: 'Cho người dân sống gần rừng',
      items: [
        { id: 'res-1', text: 'Theo dõi bản tin cấp dự báo cháy rừng (I–V) của Kiểm lâm địa phương mỗi ngày trong mùa khô.' },
        { id: 'res-2', text: 'Tuyệt đối không đốt nương rẫy, đốt thực bì hoặc đốt rác khi thời tiết hanh khô, gió lớn hay ở cấp dự báo IV–V.' },
        { id: 'res-3', text: 'Nếu đốt dọn thực bì vào thời điểm được phép, phải báo chính quyền/kiểm lâm, dọn đường băng cản lửa và canh đến khi tắt hoàn toàn.' },
        { id: 'res-4', text: 'Thường xuyên thu gom cỏ khô, lá rụng quanh nhà, chuồng trại và rìa rừng giáp đất ở.' },
        { id: 'res-5', text: 'Phát quang cây bụi và tỉa cành khô thấp quanh khu vực giáp ranh để ngắt thang nhiên liệu dẫn lửa lên tán.' },
        { id: 'res-6', text: 'Kiểm tra đường dây điện, thiết bị sinh nhiệt, bếp củi gần khu vực có cây khô hoặc mái lá.' },
        { id: 'res-7', text: 'Chuẩn bị sẵn dụng cụ chữa cháy thô sơ tại gia đình (xô nước, xẻng, câu liêm, bàn dập lửa).' },
        { id: 'res-8', text: 'Lưu sẵn số điện thoại báo cháy 114 và số đường dây nóng của hạt kiểm lâm, trưởng thôn/xã.' }
      ]
    },
    student: {
      id: 'student',
      title: 'Cho học sinh khi đi dã ngoại / cắm trại',
      items: [
        { id: 'stu-1', text: 'Tìm hiểu quy định của ban quản lý rừng, vườn quốc gia và kiểm tra cấp nguy cơ cháy trước chuyến đi.' },
        { id: 'stu-2', text: 'Chỉ nấu ăn hoặc đốt lửa trại tại khu vực bãi đất trống được cấp phép; ưu tiên dùng bếp du lịch kín gió.' },
        { id: 'stu-3', text: 'Dọn sạch lá khô, cỏ khô trong bán kính an toàn quanh bếp hoặc vòng đá trước khi nhóm lửa.' },
        { id: 'stu-4', text: 'Luôn có người lớn hoặc trưởng nhóm trực tiếp giám sát ngọn lửa; không để lửa bén khi gió đổi hướng.' },
        { id: 'stu-5', text: 'Không vứt mẩu than hồng, que diêm, bật lửa hoặc chai thủy tinh (dễ hội tụ ánh sáng) lại trong rừng.' },
        { id: 'stu-6', text: 'Dập tắt hoàn toàn bếp lửa bằng nước và đảo kỹ lớp tro cho đến khi sờ tay thấy nguội hẳn trước khi rời đi.' },
        { id: 'stu-7', text: 'Ghi nhớ lối thoát hiểm hướng về bãi trống, đường lớn hoặc khu vực ít vật liệu cháy.' },
        { id: 'stu-8', text: 'Nếu thấy khói hoặc đám cháy mới phát sinh, nhanh chóng di chuyển tới nơi an toàn và báo ngay cho người quản lý hoặc gọi 114.' }
      ]
    }
  };

  // 4. 5 Kịch bản mẫu có sẵn cho trang Thử tình huống (mỗi kịch bản chỉ đổi ĐÚNG 1 yếu tố)
  var SIM_PRESETS = [
    {
      id: 'wind',
      label: '1. Gió nhẹ vs. Gió mạnh',
      badge: 'Đúng slide đề xuất của nhóm',
      note: 'Thông số giả định để giải thích nguyên lí cháy lan.',
      diffKey: 'wind',
      shared: {
        temp: 32,
        humidity: 45,
        wind: 1, // 0: Lặng, 1: Nhẹ, 2: Vừa, 3: Mạnh
        windDir: 'E',
        fuelMoisture: 1, // 0: Ẩm, 1: Hơi khô, 2: Rất khô
        forestType: 'pine',
        continuity: 1, // 0: Rời rạc, 1: Trung bình, 2: Liền mạch
        ladder: false,
        slope: 'flat'
      },
      valueA: 1, // Gió nhẹ
      valueB: 3, // Gió mạnh
      takeaway: 'Cả hai tình huống có cùng nhiệt độ 32°C, độ ẩm không khí 45% và lớp lá khô rải rác. Khi tăng mức gió từ Nhẹ sang Mạnh, ngọn lửa bị đẩy nghiêng về phía trước, tăng lượng oxy và sấy nóng vật liệu chưa cháy nhanh hơn nên diện tích cháy xuôi gió mở rộng vượt trội.'
    },
    {
      id: 'fuel',
      label: '2. Lá ẩm vs. Lá rất khô',
      badge: 'Khác độ khô vật liệu',
      note: 'Thông số giả định minh họa nguyên lí bắt cháy.',
      diffKey: 'fuelMoisture',
      shared: {
        temp: 31,
        humidity: 45,
        wind: 2,
        windDir: 'E',
        fuelMoisture: 0,
        forestType: 'pine',
        continuity: 1,
        ladder: false,
        slope: 'flat'
      },
      valueA: 0, // Ẩm
      valueB: 2, // Rất khô
      takeaway: 'Khi lớp lá/cỏ còn ẩm (A), phần lớn nhiệt lượng ban đầu bị tiêu tốn để làm bay hơi nước nên lửa khó lan và nhanh chóng tàn. Khi lớp phủ rất khô (B), vật liệu đạt ngưỡng cháy nhanh hơn nhiều, tạo đám cháy mặt đất lan rộng.'
    },
    {
      id: 'continuity',
      label: '3. Rời rạc vs. Liền mạch',
      badge: 'Khác độ liên tục lớp phủ',
      note: 'Thông số giả định minh họa vai trò cầu nối nhiên liệu.',
      diffKey: 'continuity',
      shared: {
        temp: 33,
        humidity: 40,
        wind: 2,
        windDir: 'E',
        fuelMoisture: 1,
        forestType: 'acacia',
        continuity: 0,
        ladder: false,
        slope: 'flat'
      },
      valueA: 0, // Rời rạc
      valueB: 2, // Liền mạch
      takeaway: 'Ở lớp phủ rời rạc (A), các khoảng đất trống ngăn cản sự truyền nhiệt liên tục nên lửa thường tự dừng lại tại từng cụm. Khi vật liệu phủ liền mạch (B), ngọn lửa có cầu nối liên hoàn để lan khắp khu rừng.'
    },
    {
      id: 'ladder',
      label: '4. Không có vs. Có thang nhiên liệu',
      badge: 'Trả lời câu hỏi trung tâm',
      note: 'Thông số giả định minh họa quá trình cháy mặt đất chuyển thành cháy tán.',
      diffKey: 'ladder',
      shared: {
        temp: 34,
        humidity: 35,
        wind: 2,
        windDir: 'E',
        fuelMoisture: 2,
        forestType: 'pine',
        continuity: 2,
        ladder: false,
        slope: 'flat'
      },
      valueA: false,
      valueB: true,
      takeaway: 'Đây là lời giải trực quan cho câu hỏi trung tâm: Khi không có thang nhiên liệu (A), đám cháy chủ yếu chạy qua lớp lá dưới đất rồi để lại thân cây đứng. Khi có cây bụi, cây non và cành thấp làm thang nhiên liệu (B), lửa mặt đất leo thẳng lên tán cây, gây cháy tán dữ dội và lan xa hơn theo gió.'
    },
    {
      id: 'humidity',
      label: '5. Độ ẩm không khí 80% vs. 30%',
      badge: 'Khác độ ẩm không khí',
      note: 'Thông số giả định minh họa ảnh hưởng của thời tiết tới độ khô mặt đất.',
      diffKey: 'humidity',
      shared: {
        temp: 33,
        humidity: 80,
        wind: 2,
        windDir: 'E',
        fuelMoisture: 1,
        forestType: 'eucalyptus',
        continuity: 1,
        ladder: false,
        slope: 'flat'
      },
      valueA: 80,
      valueB: 30,
      takeaway: 'Không khí ẩm 80% (A) làm giảm tốc độ bay hơi ẩm trên mặt lá, kìm hãm cường độ ngọn lửa. Ngược lại, không khí hanh khô 30% (B) rút ẩm nhanh từ lớp lá rụng mảnh, khiến lửa bén nhạy hơn và lan rộng hơn rõ rệt.'
    }
  ];

  // 5. Đúng 7 tài liệu tham khảo có thật (đồng nhất tác giả/tổ chức - tiêu đề - năm - link - ngày truy cập)
  var REFERENCES = [
    {
      id: 'ref-1',
      num: 1,
      author: 'National Park Service (NPS)',
      title: 'Wildland Fire Behavior',
      year: 'Cập nhật 2024',
      url: 'https://home.nps.gov/articles/wildland-fire-behavior.htm',
      accessed: '03/12/2026',
      note: 'Tam giác hành vi cháy (nhiên liệu, thời tiết, địa hình), vai trò gió, độ ẩm nhiên liệu, nhựa/tinh dầu dễ cháy và hướng dốc lên.'
    },
    {
      id: 'ref-2',
      num: 2,
      author: 'National Wildfire Coordinating Group (NWCG)',
      title: 'Glossary of Wildland Fire (PMS 205) & Phân loại thời gian trễ độ ẩm nhiên liệu',
      year: 'Cập nhật 2024',
      url: 'https://www.nwcg.gov/',
      accessed: '03/12/2026',
      note: 'Định nghĩa cháy ngầm, cháy mặt đất, cháy tán, thang nhiên liệu (ladder fuels) và phân nhóm thời gian trễ độ ẩm 1h, 10h, 100h, 1000h.'
    },
    {
      id: 'ref-3',
      num: 3,
      author: 'Quốc hội nước CHXHCN Việt Nam',
      title: 'Luật Lâm nghiệp số 16/2017/QH14',
      year: '2017',
      url: 'https://vanban.chinhphu.vn/',
      accessed: '03/12/2026',
      note: 'Căn cứ pháp lý về bảo vệ rừng và phòng cháy, chữa cháy rừng tại Việt Nam.'
    },
    {
      id: 'ref-4',
      num: 4,
      author: 'Chính phủ nước CHXHCN Việt Nam',
      title: 'Nghị định số 156/2018/NĐ-CP quy định chi tiết thi hành một số điều của Luật Lâm nghiệp (Điều 46)',
      year: '2018',
      url: 'https://vanban.chinhphu.vn/',
      accessed: '03/12/2026',
      note: 'Quy định 5 cấp dự báo cháy rừng từ Cấp I đến Cấp V và quy chuẩn biển báo cấp dự báo.'
    },
    {
      id: 'ref-5',
      num: 5,
      author: 'Cục Kiểm lâm Việt Nam',
      title: 'Hệ thống thông tin cảnh báo cháy rừng & ngưỡng chỉ số tổng hợp Nesterov',
      year: 'Cập nhật 2025',
      url: 'https://kiemlam.org.vn/',
      accessed: '03/12/2026',
      note: 'Ngưỡng chỉ số Nesterov theo 5 cấp (I < 1000; II 1001–2500; III 2501–5000; IV 5001–10000; V > 10000) và phát hiện điểm cháy sớm.'
    },
    {
      id: 'ref-6',
      num: 6,
      author: 'Tổ chức Lương thực và Nông nghiệp Liên Hợp Quốc (FAO)',
      title: 'Fire Management — Integrated Fire Management',
      year: 'Cập nhật 2024',
      url: 'https://www.fao.org/forestry/',
      accessed: '03/12/2026',
      note: 'Khung tiếp cận quản lý cháy rừng tổng hợp: phòng ngừa, chuẩn bị, ứng phó và phục hồi hệ sinh thái.'
    },
    {
      id: 'ref-7',
      num: 7,
      author: 'USDA Forest Service',
      title: 'Fire Management & Hazardous Fuels Reduction',
      year: 'Cập nhật 2024',
      url: 'https://www.fs.usda.gov/',
      accessed: '03/12/2026',
      note: 'Các biện pháp giảm vật liệu cháy dễ bén lửa như đốt trước có kiểm soát và tỉa thưa tầng thấp.'
    }
  ];

  window.ChayRung.DATA = {
    GLOSSARY: GLOSSARY,
    TREE_CRITERIA: TREE_CRITERIA,
    CHECKLIST: CHECKLIST,
    SIM_PRESETS: SIM_PRESETS,
    REFERENCES: REFERENCES
  };
})();
