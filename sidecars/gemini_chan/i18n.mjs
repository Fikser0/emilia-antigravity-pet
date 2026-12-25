export const languages = { en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ja: '日本語', ko: '한국어' };

export function normalizeLanguage(value) {
  if (value === 'zh-CN') return 'zh';
  if (value === 'ko-KR') return 'ko';
  return Object.hasOwn(languages, value) ? value : 'en';
}

const copy = {
  'API-equivalent value': ['等效 API 价值', 'API 換算額', '等效 API 價值', 'API 환산 가치'],
  'This conversation': ['本会话', 'この会話', '本對話', '현재 대화'],
  'Switch API period to {period}': ['切换 API 周期至{period}', 'API の集計期間を{period}に切り替える', '切換 API 週期至{period}', 'API 집계 기간을 {period}으로 전환'],
  'Current cycle': ['本轮周期', '現在の周期', '本輪週期', '현재 주기'],
  'Cycle · {pool}': ['本轮 · {pool}', '今周期 · {pool}', '本輪 · {pool}', '현재 주기 · {pool}'],
  'Cache saved': ['缓存节省', 'キャッシュ節約', '快取節省', '캐시 절약'],
  'Saved {amount}': ['节省 {amount}', '節約 {amount}', '節省 {amount}', '{amount} 절약'],
  '{tokens} cache hit': ['缓存命中 {tokens}', 'キャッシュヒット {tokens}', '快取命中 {tokens}', '캐시 적중 {tokens}'],
  '{pool} cycle · {count} chats': ['{pool} · 本轮 {count} 个会话', '{pool} · 今周期 {count} 件', '{pool} · 本輪 {count} 個對話', '{pool} 주기 · 대화 {count}개'],
  '{pool} cycle · 1 chat': ['{pool} · 本轮 1 个会话', '{pool} · 今周期 1 件', '{pool} · 本輪 1 個對話', '{pool} 주기 · 대화 1개'],
  'Conversation total · API list-price estimate': ['本会话累计 · 按公开 API 价格估算', '会話の累計 · API 公開価格での概算', '本對話累計 · 依公開 API 價格估算', '현재 대화 누적 · 공개 API 요금 기준 추정'],
  'Uses recorded tokens. Fees such as cache storage are excluded.': ['按已记录的调用用量估算，缓存存储等附加费用不纳入。', '記録済みの利用量から算出。キャッシュ保存などの追加料金は対象外です。', '依已記錄的呼叫用量估算，快取儲存等附加費用不納入。', '기록된 토큰 사용량 기준 추정치이며, 캐시 저장 비용 등 추가 요금은 제외됩니다.'],
  'Uncached input': ['未缓存输入', 'キャッシュなしの入力', '未快取輸入', '미캐시 입력'],
  'Cache saved {amount} · {tokens} tokens hit': ['缓存省约 {amount} · 命中 {tokens} Token', 'キャッシュで約 {amount} 節約 · {tokens} トークンヒット', '快取省約 {amount} · 命中 {tokens} Token', '캐시로 약 {amount} 절약 · {tokens} 토큰 적중'],
  'Cache hits {tokens} tokens': ['缓存命中 {tokens} Token', 'キャッシュヒット {tokens} トークン', '快取命中 {tokens} Token', '캐시 적중 {tokens} 토큰'],
  'Cache details unavailable': ['暂无缓存数据', 'キャッシュデータなし', '暫無快取資料', '캐시 데이터 없음'],
  'Cache hits': ['缓存命中', 'キャッシュヒット', '快取命中', '캐시 적중'],
  'Cache writes': ['缓存写入', 'キャッシュ書き込み', '快取寫入', '캐시 쓰기'],
  'Output tokens': ['输出 Token', '出力トークン', '輸出 Token', '출력 토큰'],
  'Total tokens': ['Token 总量', '合計トークン', 'Token 總量', '총 토큰'],
  'Estimated cache read value': ['缓存读取估值', 'キャッシュ読み込みの概算額', '快取讀取估值', '캐시 읽기 추정 가치'],
  'With reads at full input price': ['不使用缓存时（仅按读取价差比较）', '読み込み分を通常の入力価格で換算', '不使用快取時（僅比較讀取價差）', '일반 입력 단가 기준 환산'],
  'Last call cache hit {percent}% ({tokens})': ['最近一次缓存命中 {percent}%（{tokens}）', '直近のキャッシュヒット {percent}%（{tokens}）', '最近一次快取命中 {percent}%（{tokens}）', '최근 호출 캐시 적중 {percent}% ({tokens})'],
  'Some model calls have no list price': ['部分模型调用未计价', '一部モデルの呼び出しは換算対象外', '部分模型呼叫未計價', '일부 모델 호출은 요금표가 없음'],
  'Ignore Reduced Motion': ['忽略系统减少动画设置', 'OS のアニメーション設定を無視', '忽略系統減少動態效果設定', '시스템 동작 줄이기 설정 무시'],
  'Settings': ['设置', '設定', '設定', '설정'],
  'Close': ['关闭', '閉じる', '關閉', '닫기'],
  'Color Theme': ['配色主题', 'カラーテーマ', '配色主題', '색상 테마'],
  'Auto · Follow Theme': ['自动 · 跟随主题', '自動 · テーマに連動', '自動 · 跟隨主題', '자동 · 테마 연동'],
  'Native': ['原生', 'ネイティブ', '原生', '네이티브'],
  'Aurora': ['极光', 'オーロラ', '極光', '오로라'],
  'Sakura': ['樱花', '桜', '櫻花', '사쿠라'],
  'Show all model quotas': ['显示全部模型额度', 'すべてのモデルの利用枠を表示', '顯示全部模型額度', '모든 모델 할당량 표시'],
  'Sidebar': ['侧边栏', 'サイドバー', '側邊欄', '사이드바'],
  'General': ['通用', '一般', '一般', '일반'],
  'Show Context Card': ['显示上下文卡片', 'コンテキストカードを表示', '顯示上下文卡片', '컨텍스트 카드 표시'],
  'Show API Value Card': ['显示等效 API 卡片', 'API 換算カードを表示', '顯示等效 API 卡片', 'API 환산 가치 카드 표시'],
  'Show Quota Card': ['显示额度卡片', '利用枠カードを表示', '顯示額度卡片', '할당량 카드 표시'],
  'Sidebar Size': ['侧边栏模型大小', 'サイドバーの表示サイズ', '側邊欄模型大小', '사이드바 크기'],
  'Compact': ['紧凑', 'コンパクト', '精簡', '컴팩트'],
  'Normal': ['标准', '標準', '標準', '보통'],
  'Large': ['放大', '大きめ', '放大', '크게'],
  'Ambient Snowfall': ['背景飘雪特效', '背景の雪エフェクト', '背景飄雪特效', '배경 눈 내림 효과'],
  'Quick interactions': ['快捷互动', 'クイックアクション', '快捷互動', '빠른 상호작용'],
  'Cast Ice Flower': ['绽放冰之花', '氷の花を咲かせる', '綻放冰之花', '얼음 꽃 피우기'],
  'Summon Puck': ['召唤帕克', 'パックを呼ぶ', '召喚帕克', '팩 소환'],
  'Feed Mana Crystal': ['投喂魔力结晶', 'マナ結晶をあげる', '投餵魔力結晶', '마나 결정 주기'],
  'Tea Break': ['喝杯热茶', 'ティータイム', '喝杯熱茶', '티 타임'],
  'Toggle Snowfall': ['切换飘雪特效', '雪エフェクトを切り替え', '切換飄雪特效', '눈 효과 전환'],
  'Gemini · 5h': ['Gemini · 5 小时', 'Gemini · 5 時間', 'Gemini · 5 小時', 'Gemini · 5시간'],
  'Gemini · Weekly': ['Gemini · 每周', 'Gemini · 週間', 'Gemini · 每週', 'Gemini · 주간'],
  'Claude / GPT · 5h': ['Claude / GPT · 5 小时', 'Claude / GPT · 5 時間', 'Claude / GPT · 5 小時', 'Claude / GPT · 5시간'],
  'Claude / GPT · Weekly': ['Claude / GPT · 每周', 'Claude / GPT · 週間', 'Claude / GPT · 每週', 'Claude / GPT · 주간'],
  'Details': ['明细', '詳細', '明細', '상세'],
  'Default model': ['默认模型', '既定のモデル', '預設模型', '기본 모델'],
  'Conversation Messages': ['对话消息', '会話メッセージ', '對話訊息', '대화 메시지'],
  'Agent Replies': ['智能体回复', 'エージェントの応答', '代理回覆', '에이전트 응답'],
  'Tool Calls': ['工具调用', 'ツール呼び出し', '工具呼叫', '도구 호출'],
  'System & Extensions': ['系统提示与扩展', 'システム指示と拡張機能', '系統提示與擴充功能', '시스템 및 확장 기능'],
  '{category}: {tokens} tokens ({percent}%)': ['{category}：{tokens} tokens（{percent}%）', '{category}：{tokens} トークン（{percent}%）', '{category}：{tokens} tokens（{percent}%）', '{category}: {tokens} 토큰 ({percent}%)'],
  'Cache hit {percent}% ({tokens})': ['缓存命中 {percent}% ({tokens})', 'キャッシュヒット {percent}%（{tokens}）', '快取命中 {percent}% ({tokens})', '캐시 적중 {percent}% ({tokens})'],
  'Cache {percent}%': ['缓存 {percent}%', 'キャッシュ {percent}%', '快取 {percent}%', '캐시 {percent}%'],
  '{tokens} free': ['剩余 {tokens}', '残り {tokens}', '剩餘 {tokens}', '{tokens} 남음'],
  'Compacted {count} · Saved {tokens}': ['已压缩 {count} 次 · 省 {tokens}', '圧縮 {count} 回 · {tokens} 節約', '已壓縮 {count} 次 · 省下 {tokens}', '{count}회 압축 · {tokens} 절약'],
  '{skills} skills · {mcp} MCP': ['{skills} 项技能 · {mcp} 个 MCP', 'スキル {skills} 件 · MCP {mcp} 件', '{skills} 項技能 · {mcp} 個 MCP', '스킬 {skills}개 · MCP {mcp}개'],
  'Actions': ['动作', 'アクション', '動作', '액션'],
  'Companion': ['看板娘', 'マスコット', '看板娘', '컴패니언'],
  'Companion actions': ['看板娘动作', 'マスコットのアクション', '看板娘動作', '컴패니언 액션'],
  'Pet {name}': ['摸摸{name}', '{name}をなでる', '摸摸{name}', '{name} 쓰다듬기'],
  '{count} pets': ['摸了 {count} 次', 'なでた回数 {count} 回', '摸了 {count} 次', '{count}번 쓰다듬음'],
  'Language': ['语言', '言語', '語言', '언어'],
  'Auto': ['自动', '自動', '自動', '자동'],
  'Manual': ['手动', '手動', '手動', '수동'],
  'Auto · Follow Agent': ['自动 · 跟随智能体', '自動 · エージェントに連動', '自動 · 跟隨代理', '자동 · 에이전트 연동'],
  'Auto · Follow Antigravity': ['自动 · 跟随 Antigravity', '自動 · Antigravity に連動', '自動 · 跟隨 Antigravity', '자동 · Antigravity 연동'],
  'Resume Auto · Follow Agent': ['恢复自动 · 跟随智能体', '自動に戻す · エージェントに連動', '恢復自動 · 跟隨代理', '자동 모드로 복귀 · 에이전트 연동'],
  'Choose an action': ['选择动作', 'アクションを選ぶ', '選擇動作', '액션 선택'],
  '{count} active': ['{count} 项进行中', '{count} 件が実行中', '{count} 項進行中', '{count}개 실행 중'],
  'Pinned: {action}': ['已固定：{action}', '固定中：{action}', '已固定：{action}', '고정됨: {action}'],
  'Work States': ['工作状态', '作業中のしぐさ', '工作狀態', '작업 상태'],
  'Reactions & Specials': ['互动与特效', 'リアクション・特別演出', '互動與特效', '반응 및 스페셜'],
  'Chill & Vibes': ['休闲时刻', 'リラックス', '休閒時刻', '휴식 및 일상'],
  'Model Quotas': ['模型额度', 'モデルの利用枠', '模型額度', '모델 할당량'],
  'Refresh Quota': ['刷新额度', '利用枠を更新', '重新整理額度', '할당량 새로고침'],
  'Checking quotas…': ['正在查询额度…', '利用枠を確認中…', '正在查詢額度…', '할당량 확인 중…'],
  'Quota unavailable': ['暂无额度数据', '利用枠の情報なし', '暫無額度資料', '할당량 정보 없음'],
  'Weekly limit': ['每周额度', '週間の上限', '每週額度', '주간 한도'],
  '5h limit': ['5 小时额度', '5 時間の上限', '5 小時額度', '5시간 한도'],
  'Weekly': ['每周', '週間', '每週', '주간'],
  '5h': ['5 小时', '5 時間', '5 小時', '5시간'],
  'Gemini Models': ['Gemini 模型', 'Gemini モデル', 'Gemini 模型', 'Gemini 모델'],
  'Claude and GPT models': ['Claude 和 GPT 模型', 'Claude と GPT のモデル', 'Claude 與 GPT 模型', 'Claude 및 GPT 모델'],
  'Reset due': ['等待重置', 'リセット待ち', '等待重設', '초기화 대기 중'],
  'Resets in {time}': ['{time}后重置', 'あと {time} でリセット', '{time}後重設', '{time} 후 초기화'],
  'Weekly quota segments': ['周额度分段', '週間利用枠を分割', '週額度分段', '주간 할당량 분할'],
  'Off': ['关闭', 'オフ', '關閉', '끄기'],
  'Weekly days': ['按每周使用日', '毎週の利用曜日', '按每週使用日', '주간 사용 요일'],
  'Custom segments': ['自定义格数', '分割数を指定', '自訂格數', '사용자 지정 분할'],
  'Mon': ['一', '月', '一', '월'],
  'Monday': ['星期一', '月曜日', '星期一', '월요일'],
  'Tue': ['二', '火', '二', '화'],
  'Tuesday': ['星期二', '火曜日', '星期二', '화요일'],
  'Wed': ['三', '水', '三', '수'],
  'Wednesday': ['星期三', '水曜日', '星期三', '수요일'],
  'Thu': ['四', '木', '四', '목'],
  'Thursday': ['星期四', '木曜日', '星期四', '목요일'],
  'Fri': ['五', '金', '五', '금'],
  'Friday': ['星期五', '金曜日', '星期五', '금요일'],
  'Sat': ['六', '土', '六', '토'],
  'Saturday': ['星期六', '土曜日', '星期六', '토요일'],
  'Sun': ['日', '日', '日', '일'],
  'Sunday': ['星期日', '日曜日', '星期日', '일요일'],
  'Segments': ['分段数', '分割数', '分段數', '분할 수'],
  'Today’s floor: keep {percent} for 1 more day': ['今日底线：留 {percent} 给后续 1 天', '今日の目安：残り1日分に {percent} を確保', '今日底線：留 {percent} 給後續 1 天', '오늘 기준선: 남은 1일용으로 {percent} 확보'],
  'Today’s floor: keep {percent} for {days} more days': ['今日底线：留 {percent} 给后续 {days} 天', '今日の目安：残り{days}日分に {percent} を確保', '今日底線：留 {percent} 給後續 {days} 天', '오늘 기준선: 남은 {days}일용으로 {percent} 확보'],
  'Today +{percent}%': ['今日余 +{percent}%', '今日の余裕 +{percent}%', '今日餘 +{percent}%', '오늘 여유 +{percent}%'],
  'Over −{percent}%': ['超支 −{percent}%', '超過 −{percent}%', '超支 −{percent}%', '초과 −{percent}%'],
  '{percent} remaining': ['剩余 {percent}', '残り {percent}', '剩餘 {percent}', '{percent} 남음'],
  'Context': ['上下文', 'コンテキスト', '上下文', '컨텍스트'],
  'Context: {usage}': ['上下文：{usage}', 'コンテキスト：{usage}', '上下文：{usage}', '컨텍스트: {usage}'],
  'Context: unavailable': ['暂无上下文数据', 'コンテキストの情報なし', '暫無上下文資料', '컨텍스트 정보 없음'],
  'Usage unavailable': ['暂无用量数据', '使用量の情報なし', '暫無用量資料', '사용량 정보 없음'],
  'Quiet Bubbles': ['减少闲聊气泡', 'ひとりごとを控えめに', '減少閒聊氣泡', '조용한 말풍선'],
  'Automatic Bubbles': ['自动气泡', '自動でふきだしを表示', '自動氣泡', '자동 말풍선'],
  'Sound Effects': ['音效', '効果音', '音效', '효과음'],
  'Check for updates': ['检查新版本', 'アップデート確認', '檢查新版本', '업데이트 확인'],
  'Check now': ['立即检查', '今すぐ確認', '立即檢查', '지금 확인'],
  'Checking for updates…': ['正在检查新版本…', 'アップデートを確認中…', '正在檢查新版本…', '업데이트 확인 중…'],
  'You’re up to date.': ['已是最新版本。', '最新版です。', '已是最新版本。', '최신 버전입니다.'],
  'Update check failed.': ['检查失败。', 'アップデートを確認できませんでした。', '檢查失敗。', '업데이트를 확인하지 못했습니다.'],
  'New version {version}': ['发现新版本 {version}', '新バージョン {version}', '發現新版本 {version}', '새 버전 {version}'],
  'Copy command': ['复制命令', 'コマンドをコピー', '複製指令', '명령 복사'],
  'Copy update command': ['复制更新命令', '更新コマンドをコピー', '複製更新指令', '업데이트 명령 복사'],
  'Update command': ['更新命令', '更新コマンド', '更新指令', '업데이트 명령'],
  'Release notes': ['发布说明', 'リリースノート', '發行說明', '릴리스 노트'],
  'Ignore this version': ['忽略此版本', 'このバージョンを無視', '忽略此版本', '이 버전 무시'],
  'Copied': ['已复制', 'コピーしました', '已複製', '복사됨'],
  'Pop speech bubble': ['戳破气泡', '吹き出しを割る', '戳破氣泡', '말풍선 닫기'],
  'Quota refresh could not reach Emilia.': ['无法联系爱蜜莉雅刷新额度。', 'エミリアに接続できず、利用枠を更新できませんでした。', '無法聯繫愛蜜莉雅重新整理額度。', '할당량을 새로고침하기 위해 에밀리아에 연결하지 못했습니다.'],
  'Emilia could not save the change.': ['爱蜜莉雅没能保存这次修改。', 'エミリアが変更を保存できませんでした。', '愛蜜莉雅沒能儲存這次變更。', '에밀리아가 변경 사항을 저장하지 못했습니다.'],
  'Emilia could not load its actions. Reopen the panel to try again.': ['动作加载失败，请重新打开面板。', 'アクションを読み込めませんでした。パネルを開き直してください。', '動作載入失敗，請重新開啟面板。', '액션을 불러오지 못했습니다. 패널을 다시 열어 주세요.'],
  'Reconnecting to Emilia…': ['正在重新连接爱蜜莉雅…', 'エミリアに再接続中…', '正在重新連線愛蜜莉雅…', '에밀리아에 다시 연결 중…']
};

const actionCopy = {
  idle: ['待机', '待機', '待機', '대기'], thinking: ['思考', '考え中', '思考', '생각 중'], coding: ['写代码', 'コーディング', '寫程式', '코딩 중'],
  reading: ['读资料', '読書中', '讀資料', '자료 읽기'], running: ['运行中', '実行中', '執行中', '실행 중'], done: ['任务完成', '作業完了', '任務完成', '작업 완료'],
  error: ['报错慌张', 'エラーであたふた', '報錯慌張', '오류 발생'], low_quota: ['额度告急', '利用枠わずか', '額度告急', '할당량 부족'],
  petting: ['摸摸头', 'なでなで', '摸摸頭', '쓰담쓰담'], reset_hype: ['额度回满', '利用枠が回復', '額度回滿', '할당량 충전 완료'],
  searching: ['寻找线索', '調べ物', '尋找線索', '단서 찾기'], sweat: ['赶工', '追い込み', '趕工', '마감 질주'], sleeping: ['打个盹', 'お昼寝', '打個盹', '낮잠'],
  coffee: ['咖啡时间', 'コーヒー休憩', '咖啡時間', '커피 타임'], proud: ['得意一下', 'ドヤ顔', '得意一下', '으쓱'],
  music: ['听歌摇摆', '音楽にノる', '聽歌搖擺', '음악 감상'], waiting: ['等一会儿', '待ち時間', '等一會兒', '기다리기'],
  magic: ['星光魔法', '星の魔法', '星光魔法', '별빛 마법'], spin: ['转个圈', 'ひと回り', '轉個圈', '한 바퀴 빙글'], wave: ['挥手打招呼', '手を振る', '揮手打招呼', '손 흔들기'],
  wrench: ['扳手修理', 'レンチで修理', '扳手修理', '렌치 수리'], notes: ['记笔记', 'メモを取る', '記筆記', '메모하기'],
  brainstorm: ['灵光一闪', 'ひらめき', '靈光一閃', '반짝 영감'], dangling: ['悬空晃脚', 'ぶら下がる', '懸空晃腳', '대롱대롱'],
  eat_tokens: ['吃 Token', 'トークンのおやつ', '吃 Token', '토큰 간식'], edge_peek: ['贴边探头', '端からひょっこり', '貼邊探頭', '빼꼼 엿보기'],
  holo_desk: ['全息工作台', 'ホログラム作業机', '全息工作台', '홀로그램 책상'], holo_panels: ['悬浮面板', '空中パネル', '懸浮面板', '공중 패널'],
  pout_turn: ['傲娇转身', 'ぷいっとそっぽ', '傲嬌轉身', '흥 삐짐'],
  puck: ['召唤帕克', 'パック召喚', '召喚帕克', '팩 소환'],
  ice_bloom: ['冰之花', '氷の花', '冰之花', '얼음 꽃'],
  blush: ['害羞脸红', '照れ隠し', '害羞臉紅', '수줍음'],
  stretch: ['伸个懒腰', '背伸び', '伸個懶腰', '기지개']
};

function entryFor(entries, language) {
  return entries?.[['zh', 'ja', 'zh-TW', 'ko'].indexOf(normalizeLanguage(language))];
}

export function t(language, key, values = {}) {
  return (entryFor(copy[key], language) ?? key)
    .replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

export function actionLabel(language, action) {
  return entryFor(actionCopy[action?.id], language) ?? action?.label ?? 'Idle';
}

export function quotaName(language, name) {
  const normalized = name.replace('Claude & GPT', 'Claude / GPT');
  return Object.hasOwn(copy, normalized) ? t(language, normalized)
    : normalized.replace(/ · (Weekly|5h)$/, (_, period) => ' · ' + t(language, period));
}

export function contextTooltip(language, context) {
  return context?.details?.[0]
    ? t(language, 'Context: {usage}', { usage: context.details[0] })
    : t(language, 'Context: unavailable');
}
