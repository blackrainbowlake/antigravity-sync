const keys = [
  'Actual model',
  'Actual response',
  'Routing variant',
  'Same-family routing variant (often rollout or tiering)',
  'Cross-family model',
  'Matched',
  'Switched in session',
  'Switched in turn',
  'Synced with account switch',
  'Switched within same account',
  'Routing variant/diff',
  'Service tier',
  'Full model',
  'Expand routing variants',
  'Collapse routing variants',
  'Unrecorded',
  'Historical cache or empty-stream requests without recorded response model',
  'Streaming avg (excl. buffered)',
  'Whole-request samples excluded',
  'Whole-request samples only',
  'View variant in Requests',
  'Clear variant filter'
];

const translations = {
  fr: [
    'Modèle réel', 'Réponse réelle', 'Variante de routage',
    'Variante de la même famille (souvent déploiement progressif ou palier)',
    'Autre famille de modèle',
    'Conforme', 'Changé dans la session', 'Changé dans ce tour',
    'Synchronisé avec le changement de compte', 'Changé sur le même compte',
    'Variante / écart de routage', 'Niveau de service', 'Modèle complet',
    'Afficher les variantes de routage', 'Masquer les variantes de routage', 'Non enregistré',
    'Requêtes de cache historique ou flux vide sans modèle de réponse enregistré',
    'Moyenne en flux (hors tampon court)', 'Échantillons globaux exclus',
    'Échantillons globaux uniquement', 'Voir cette variante dans les requêtes',
    'Effacer le filtre de variante'
  ],
  ja: [
    '実際のモデル', '実際の応答モデル', 'ルーティング変種',
    '同一ファミリーの変種（段階配信やティア分けなど）',
    '別ファミリーモデル',
    '一致', 'セッション内で切替', 'このターンで切替',
    'アカウント切替と同期', '同一アカウント内で切替',
    'ルーティング変種/差異', 'サービス層', '完全なモデル名',
    'ルーティング変種の比較を展開', 'ルーティング変種の比較を折りたたむ', '未記録',
    '応答モデルが未記録の過去キャッシュまたは空ストリーム要求',
    'ストリーミング平均速度（バッファ除外）', '全体計測サンプルを除外',
    '全体計測サンプルのみ', 'リクエスト一覧でこの変種を表示',
    '変種フィルターを解除'
  ],
  ko: [
    '실제 모델', '실제 응답 모델', '라우팅 변형',
    '동일 계열 라우팅 변형 (주로 점진 배포 또는 등급 분기)',
    '다른 계열 모델',
    '일치', '세션 중 전환', '이 턴에서 전환',
    '계정 전환과 동기화', '동일 계정 내 전환',
    '라우팅 변형/차이', '서비스 등급', '전체 모델명',
    '라우팅 변형 비교 펼치기', '라우팅 변형 비교 접기', '미기록',
    '응답 모델이 기록되지 않은 이전 캐시 또는 빈 스트림 요청',
    '스트리밍 평균 속도 (버퍼 제외)', '전체 구간 샘플 제외',
    '전체 구간 샘플만 존재', '요청 목록에서 이 변형 보기',
    '변형 필터 지우기'
  ],
  de: [
    'Tatsächliches Modell', 'Tatsächliche Antwort', 'Routing-Variante',
    'Variante derselben Familie (oft Rollout oder Stufe)',
    'Andere Modellfamilie',
    'Übereinstimmend', 'In Sitzung gewechselt', 'In diesem Zug gewechselt',
    'Mit Kontowechsel synchron', 'Innerhalb desselben Kontos gewechselt',
    'Routing-Variante/-Abweichung', 'Service-Stufe', 'Vollständiges Modell',
    'Routing-Varianten ausklappen', 'Routing-Varianten einklappen', 'Nicht erfasst',
    'Alte Cache- oder leere Stream-Anfragen ohne erfasstes Antwortmodell',
    'Streaming-Schnitt (ohne Puffer)', 'Gesamtlaufzeit-Proben ausgeschlossen',
    'Nur Gesamtlaufzeit-Proben', 'Diese Variante in Anfragen anzeigen',
    'Variantenfilter löschen'
  ],
  es: [
    'Modelo real', 'Respuesta real', 'Variante de enrutamiento',
    'Variante de la misma familia (suele ser despliegue gradual o nivel)',
    'Otra familia de modelo',
    'Coincide', 'Cambiado en la sesión', 'Cambiado en este turno',
    'Sincronizado con cambio de cuenta', 'Cambiado en la misma cuenta',
    'Variante/diferencia de ruta', 'Nivel de servicio', 'Modelo completo',
    'Desplegar variantes de ruta', 'Contraer variantes de ruta', 'Sin registro',
    'Solicitudes de caché antigua o flujo vacío sin modelo de respuesta registrado',
    'Promedio en flujo (sin búfer corto)', 'Muestras completas excluidas',
    'Solo muestras completas', 'Ver esta variante en solicitudes',
    'Quitar filtro de variante'
  ],
  ru: [
    'Фактическая модель', 'Фактический ответ', 'Вариант маршрутизации',
    'Вариант того же семейства (обычно раскатка или уровень)',
    'Другое семейство моделей',
    'Совпадает', 'Переключено в сессии', 'Переключено в этом шаге',
    'Синхронно со сменой аккаунта', 'Переключено в том же аккаунте',
    'Вариант/отличие маршрута', 'Уровень сервиса', 'Полное имя модели',
    'Показать сравнение вариантов', 'Свернуть сравнение вариантов', 'Не записано',
    'Запросы из старого кэша или пустого потока без записанной модели ответа',
    'Средняя потоковая скорость (без буфера)', 'Исключены сквозные выборки',
    'Только сквозные выборки', 'Показать этот вариант в запросах',
    'Сбросить фильтр варианта'
  ],
  vi: [
    'Mô hình thực tế', 'Phản hồi thực tế', 'Biến thể định tuyến',
    'Biến thể cùng dòng (thường do triển khai thử hoặc phân tầng)',
    'Khác dòng mô hình',
    'Khớp', 'Đã chuyển trong phiên', 'Đã chuyển trong lượt này',
    'Cùng lúc đổi tài khoản', 'Chuyển trong cùng tài khoản',
    'Biến thể/khác biệt định tuyến', 'Mức dịch vụ', 'Mô hình đầy đủ',
    'Mở rộng so sánh biến thể', 'Thu gọn so sánh biến thể', 'Chưa ghi nhận',
    'Yêu cầu từ bộ nhớ đệm cũ hoặc luồng rỗng chưa ghi nhận mô hình phản hồi',
    'Trung bình truyền luồng (loại trừ bộ đệm)', 'Đã tách mẫu toàn trình',
    'Chỉ có mẫu toàn trình', 'Xem biến thể này trong yêu cầu',
    'Xóa bộ lọc biến thể'
  ],
  'pt-BR': [
    'Modelo real', 'Resposta real', 'Variante de roteamento',
    'Variante da mesma família (em geral lançamento gradual ou camada)',
    'Outra família de modelo',
    'Compatível', 'Alternado na sessão', 'Alternado neste turno',
    'Sincronizado com troca de conta', 'Alternado na mesma conta',
    'Variante/diferença de rota', 'Camada de serviço', 'Modelo completo',
    'Expandir variantes de rota', 'Recolher variantes de rota', 'Não registrado',
    'Solicitações de cache antigo ou fluxo vazio sem modelo de resposta registrado',
    'Média em fluxo (sem buffer curto)', 'Amostras completas excluídas',
    'Apenas amostras completas', 'Ver esta variante nas solicitações',
    'Limpar filtro de variante'
  ],
  tr: [
    'Gerçek model', 'Gerçek yanıt modeli', 'Yönlendirme varyantı',
    'Aynı aile varyantı (genellikle kademeli dağıtım veya katman)',
    'Farklı model ailesi',
    'Eşleşiyor', 'Oturumda değişti', 'Bu turda değişti',
    'Hesap değişimiyle eşzamanlı', 'Aynı hesap içinde değişti',
    'Yönlendirme varyantı/farkı', 'Hizmet katmanı', 'Tam model adı',
    'Yönlendirme varyantlarını aç', 'Yönlendirme varyantlarını kapat', 'Kaydedilmedi',
    'Yanıt modeli kaydedilmemiş eski önbellek veya boş akış istekleri',
    'Akış ortalaması (tampon hariç)', 'Tam istek örnekleri hariç',
    'Yalnızca tam istek örnekleri', 'Bu varyantı isteklerde görüntüle',
    'Varyant filtresini temizle'
  ],
  th: [
    'โมเดลจริง', 'โมเดลที่ตอบกลับจริง', 'รุ่นย่อยการกำหนดเส้นทาง',
    'รุ่นย่อยตระกูลเดียวกัน (มักเป็นการทยอยเปิดหรือแบ่งระดับ)',
    'คนละตระกูลโมเดล',
    'ตรงกัน', 'สลับระหว่างเซสชัน', 'สลับในรอบนี้',
    'ตรงกับการสลับบัญชี', 'สลับภายในบัญชีเดิม',
    'รุ่นย่อย/ความต่างเส้นทาง', 'ระดับบริการ', 'ชื่อโมเดลเต็ม',
    'ขยายการเปรียบเทียบรุ่นย่อย', 'ย่อการเปรียบเทียบรุ่นย่อย', 'ไม่ได้บันทึก',
    'คำขอจากแคชเก่าหรือสตรีมว่างที่ไม่ได้บันทึกโมเดลที่ตอบกลับ',
    'ความเร็วเฉลี่ยแบบสตรีม (ไม่รวมบัฟเฟอร์สั้น)', 'แยกตัวอย่างแบบรวมเวลาออกแล้ว',
    'มีเฉพาะตัวอย่างแบบรวมเวลา', 'ดูรุ่นย่อยนี้ในรายการคำขอ',
    'ล้างตัวกรองรุ่นย่อย'
  ]
};

export function modelRoutingUiEntries(language) {
  const list = translations[language];
  if (!list) return {};
  return Object.fromEntries(keys.map((key, index) => [key, list[index]]));
}
