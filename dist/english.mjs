import {speech,characterSpeech} from './english-voice.mjs';
import {hostName} from './valley.mjs';
import {locals,totalResidents} from './locals.mjs';
// Original dialogues. Each block forms a three-turn conversation.
// The other two responses in the same scene are the alternative replies.
const scripts=`#5級
@初めてのあいさつ
Hello! What's your name?|こんにちは。名前は？|I'm Meowl.|ミャウルです。
Where are you from?|出身はどこ？|I'm from Japan.|日本です。
How old are you?|何歳？|I'm ten years old.|10歳です。
@家族の写真
Who's this?|この人は誰？|She's my sister.|私の姉です。
What's her name?|名前は何？|Her name is Yui.|ユイです。
Does she like cats?|猫が好き？|Yes, she loves them.|うん、大好きです。
@朝ごはん
Good morning! Are you hungry?|おはよう。お腹すいた？|Yes, I am.|うん、すいたよ。
What do you want for breakfast?|朝ごはんは何がいい？|Bread and eggs, please.|パンと卵をお願いします。
Where's your cup?|コップはどこ？|It's on the table.|テーブルの上だよ。
@学校の時間割
What day is it today?|今日は何曜日？|It's Monday.|月曜日です。
What time is math class?|算数は何時から？|It's at nine.|9時からです。
Do you like math?|算数は好き？|Yes, it's fun.|うん、楽しいよ。
@放課後の遊び
What sport do you like?|どんなスポーツが好き？|I like soccer.|サッカーが好きです。
Where do you play?|どこでやるの？|In the park.|公園でやるよ。
Who plays with you?|誰とやるの？|My friends do.|友達とだよ。
@果物を買う
Can I help you?|何をお探しですか？|I'd like some apples.|リンゴをください。
How many do you want?|いくつですか？|Three, please.|3つお願いします。
Do you need a bag?|袋はいりますか？|No, thank you.|いいえ、大丈夫です。
@天気と服装
How's the weather today?|今日の天気は？|It's rainy.|雨だよ。
Where's your umbrella?|傘はどこ？|It's by the door.|ドアのそばだよ。
What color is it?|何色なの？|It's yellow.|黄色だよ。
@町で道を聞く
Excuse me. Where's the station?|すみません。駅はどこですか？|It's next to the bank.|銀行の隣です。
Is it far from here?|ここから遠いですか？|No, it's near here.|いいえ、近くです。
Thank you very much!|どうもありがとう！|You're welcome.|どういたしまして。
@ペットの世話
Do you have a pet?|ペットはいる？|Yes, I have a dog.|うん、犬がいるよ。
What does he eat?|何を食べるの？|He eats dog food.|ドッグフードを食べるよ。
When do you walk him?|いつ散歩させる？|Every morning.|毎朝だよ。
@村で魚とり
What can you see in the river?|川に何が見える？|I can see a fish.|魚が見えるよ。
Can you catch it?|捕まえられる？|Yes, I can.|うん、できるよ。
Where's your nest?|巣はどこ？|It's under that tree.|あの木の下だよ。
#4級
@週末の約束
Are you free on Saturday?|土曜は空いてる？|Yes, after lunch.|うん、お昼の後なら。
What do you want to do?|何をしたい？|Let's go shopping.|買い物に行こう。
Where shall we meet?|どこで会おうか？|In front of the bookstore.|本屋の前で。
@カフェで注文
What would you like to drink?|飲み物は何にしますか？|I'd like a hot chocolate.|ホットチョコレートをください。
What size would you like?|サイズは？|A small one, please.|小さいものでお願いします。
Is that for here or to go?|店内ですか、お持ち帰りですか？|For here, please.|店内でお願いします。
@服の試着
Which shirt do you like?|どちらのシャツが好き？|I like the blue one.|青い方が好きです。
Would you like to try it on?|試着しますか？|Yes. Where can I change?|はい。どこで着替えられますか？
How does it fit?|サイズはいかがですか？|It's a little too big.|少し大きすぎます。
@バスに乗る
Where are you going?|どこへ行くの？|To the city library.|市立図書館へ。
Which bus goes there?|そこへは何番のバスで行ける？|Bus number six.|6番のバスだよ。
How long does it take?|どのくらいかかる？|About twenty minutes.|20分くらい。
@誕生日のお祝い
When is your birthday?|誕生日はいつ？|It's on May fifth.|5月5日です。
What did you get last year?|去年は何をもらった？|I got a new bike.|新しい自転車をもらったよ。
Who gave it to you?|誰がくれたの？|My grandparents did.|祖父母だよ。
@家のお手伝い
What are you doing now?|今、何をしてるの？|I'm washing the dishes.|お皿を洗ってるよ。
Can I help?|手伝おうか？|Yes, please dry them.|うん、拭いてほしいな。
Where should I put them?|どこに置けばいい？|On the top shelf.|一番上の棚だよ。
@なくし物
What did you lose?|何をなくしましたか？|I lost my backpack.|リュックをなくしました。
What does it look like?|どんな見た目ですか？|It's red with white stars.|赤地に白い星の模様です。
Where did you last see it?|最後に見たのはどこですか？|At the bus stop.|バス停です。
@写真を頼む
Could you take our picture?|写真を撮ってもらえますか？|Sure. Give me your phone.|もちろん。スマホを貸して。
Where should we stand?|どこに立てばいい？|By those flowers.|あの花のそばに。
How many pictures did you take?|何枚撮った？|I took five.|5枚撮ったよ。
@季節の楽しみ
Which season do you like best?|どの季節が一番好き？|I like summer best.|夏が一番好き。
Why do you like it?|どうして好きなの？|Because I can swim outside.|外で泳げるからだよ。
How often do you go swimming?|どのくらいの頻度で泳ぎに行くの？|Twice a week.|週に2回だよ。
@空の散歩
How was your flight yesterday?|昨日の飛行はどうだった？|It was wonderful!|最高だったよ！
What did you see from the sky?|空から何が見えた？|I saw a long river.|長い川が見えたよ。
Where are you going to fly next?|次はどこへ飛ぶつもり？|Over the mountains.|山を越えていくよ。
#3級
@聞き返しと確認
The tour starts at a quarter to eight.|ツアーは8時15分前に出発です。|Sorry, could you say that again?|すみません、もう一度お願いできますか？
Seven forty-five. Is that clear?|7時45分です。わかりましたか？|Yes, I wrote it down.|はい、書き留めました。
Where does the group meet?|集合場所はどこでしたか？|Outside the main gate.|正門の外です。
@レストランの予約
I'd like to book a table. Are you open tonight?|席を予約したいのですが今夜は営業していますか？|Yes, we're open until ten.|はい、10時までです。
How many people can sit by the window?|窓際の席には何人座れますか？|Up to four people.|4人までです。
Whose name is the reservation under?|予約のお名前は？|It's under Tanaka.|田中です。
@駅で乗り換え
Does this train go to the airport?|この電車は空港まで行きますか？|You need to change at Central.|セントラル駅で乗り換えてください。
How many stops is that from here?|ここから何駅ですか？|It's the third stop.|3つ目です。
Which platform should I go to there?|そこでは何番ホームに行けばいいですか？|Look for platform four.|4番ホームを探してください。
@病院の受付
What brings you in today?|今日はどうされましたか？|I have a sore throat.|喉が痛いです。
How long have you had it?|いつからですか？|Since yesterday morning.|昨日の朝からです。
Have you been here before?|当院は以前も利用されましたか？|No, this is my first visit.|いいえ、初めてです。
@電話の伝言
May I speak to Ken, please?|ケンさんをお願いします。|I'm afraid he's out right now.|あいにく外出中です。
When will he be back?|いつ戻りますか？|In about an hour.|1時間くらいで戻ります。
Could you give him a message?|伝言をお願いできますか？|Of course. What should I tell him?|もちろんです。何と伝えましょう？
@誘いを断る
Would you like to join us for dinner tonight?|今夜一緒に食事しない？|Sorry, I already have plans.|ごめん、もう予定があるんだ。
How about tomorrow instead?|代わりに明日はどう？|Tomorrow works for me.|明日なら大丈夫だよ。
What time should I pick you up?|何時に迎えに行こうか？|Around six would be great.|6時ごろだと助かるよ。
@留学先の学校
How long have you studied English?|英語をどのくらい勉強していますか？|For about three years.|3年ほどです。
Which skill is hardest for you?|どの技能が一番難しいですか？|Listening is the hardest.|聞き取りです。
How do you practice it?|どう練習していますか？|I listen to short stories every day.|毎日短い物語を聞きます。
@郵便局で発送
Where are you sending this package?|荷物の送り先は？|To my aunt in Canada.|カナダのおばのところです。
What's inside the box?|箱の中身は何ですか？|Some books and a scarf.|本数冊とマフラーです。
When does it need to arrive?|いつまでに届けたいですか？|By next Friday, please.|次の金曜までにお願いします。
@ホテルに到着
Do you have a reservation?|ご予約はありますか？|Yes, I booked online.|はい、ネットで予約しました。
How many nights are you staying?|何泊されますか？|Just two nights.|2泊だけです。
What would you like to know about breakfast?|朝食について何を知りたいですか？|Could you tell me where it's served?|会場を教えていただけますか？
@友達に謝る
What happened to my umbrella?|私の傘はどうしたの？|I'm sorry I left it on the train.|電車に置き忘れたんだ。ごめん。
Have you called the station yet?|駅にはもう電話した？|Yes, they found it.|うん、見つかったって。
When can you pick it up?|いつ取りに行ける？|After school today.|今日の放課後だよ。
#準2級
@初出勤
Welcome aboard! Which team are you joining?|ようこそ！どのチームに入るの？|I'll be working in customer support.|顧客サポートを担当します。
What did you do before joining us?|入社前は何をしていましたか？|I worked at a hotel for two years.|ホテルで2年間働いていました。
Is there anything you need to get started?|仕事を始めるのに必要なものは？|Could you show me how to log in?|ログイン方法を教えていただけますか？
@返品と交換
What's wrong with the headphones?|ヘッドホンの不具合は何ですか？|I can only hear sound on one side.|片方しか聞こえません。
Do you have proof of purchase?|購入の証明はありますか？|Here's the receipt from yesterday.|昨日のレシートです。
Would you prefer a refund or an exchange?|返金と交換のどちらがいいですか？|I'd like another pair, please.|別のものに交換してください。
@空港での手続き
Where are you flying today?|本日の目的地はどちらですか？|I'm on the flight to Sydney.|シドニー行きです。
Are you checking any baggage?|預ける荷物はありますか？|Just this suitcase. I'll carry the rest.|このスーツケースだけです。残りは持ち込みます。
Do you have a seat preference?|座席のご希望は？|An aisle seat if possible.|できれば通路側でお願いします。
@アレルギーを伝える
Is there anything you can't eat?|食べられないものはありますか？|I'm allergic to peanuts.|ピーナッツアレルギーがあります。
Which dish would you like me to check?|どの料理について確認しましょうか？|Could you check the salad dressing?|サラダのドレッシングを確認していただけますか？
I'm not sure what's in it.|何が入っているか分かりません。|Could you ask the chef, please?|料理長に聞いてもらえませんか？
@道に迷ったら
What building can you see from there?|そこからどの建物が見える？|There's a tall hotel across the street.|道の向こうに高いホテルがあるよ。
Which way are you facing?|どっちを向いている？|I'm facing the river.|川の方を向いてる。
How can I find you in the crowd?|人混みでどうやって君を見つければいい？|Look for my bright orange hat.|鮮やかなオレンジの帽子が目印だよ。
@新居を探す
What kind of apartment are you looking for?|どんな部屋を探していますか？|A quiet place close to the station.|駅に近くて静かな所です。
How much can you spend on rent?|家賃はいくらまで出せますか？|Up to eighty thousand yen a month.|月に8万円までです。
When would you like to move in?|入居希望日は？|At the beginning of April.|4月の初めです。
@オンライン会議
Can you hear me clearly?|声ははっきり聞こえますか？|Your voice keeps cutting out.|声が途切れてしまいます。
What should I do about the connection?|接続はどうしたらいいでしょう？|Try turning off your camera.|カメラを切ってみてください。
Did you get the link I sent?|送ったリンクは届きましたか？|Yes, I've opened the document.|はい、資料を開きました。
@ホームステイ
What time do you usually get up?|普段は何時に起きますか？|Around seven on weekdays.|平日は7時ごろです。
How do you usually get to school?|いつもどうやって通学しますか？|I ride my bike unless it rains.|雨の日以外は自転車です。
Which chores can you help with?|どんな家事を手伝えますか？|I can take out the trash.|ごみ出しができます。
@財布をなくしたら
How can we help you today?|どうされましたか？|I'd like to report a missing wallet.|財布の紛失を届けたいです。
Can you describe the wallet?|財布の特徴を教えてください。|It's made of brown leather.|茶色の革製です。
What was inside it?|中に何が入っていましたか？|My student ID and some cash.|学生証と現金が少しです。
@困った人を助ける
Excuse me. Could you help me with this stroller?|すみません。ベビーカーを運ぶのを手伝ってもらえますか？|Of course. Which end should I hold?|もちろんです。どちら側を持てばいいですか？
How far is the elevator from here?|ここからエレベーターまでどれくらいですか？|It's just around the corner.|すぐ角を曲がった所です。
How can I thank you?|どうお礼をしたらいいでしょう？|Don't worry about it. I'm happy to help.|お気になさらず。お役に立ててうれしいです。
#準2級プラス
@美容院で相談
How would you like your hair cut today?|今日はどんな髪型にしますか？|I'd like it shorter on the sides.|横を短くしてください。
How much should I take off the top?|上はどれくらい切りますか？|About two centimeters, please.|2センチくらいお願いします。
How do you style it in the morning?|朝はどうやって髪を整えますか？|I just brush it and let it dry naturally.|ブラシをかけて自然に乾かすだけです。
@スマホの契約
What do you mainly use your phone for?|主にスマホを何に使いますか？|I stream videos on my way to work.|通勤中に動画を見ます。
How much data do you use each month?|毎月の通信量はどのくらいですか？|Usually a little under ten gigabytes.|たいてい10ギガ弱です。
What would you like to keep from your old plan?|今の契約から何を引き継ぎたいですか？|I'd like to keep my current number.|今の電話番号を使いたいです。
@配達の問い合わせ
Why are you calling about your order?|ご注文についてどんなお問い合わせですか？|It says delivered, but nothing has arrived.|配達済みと表示されますが届いていません。
Which places have you checked?|どこを確認しましたか？|I've checked the porch and the mailbox.|玄関先と郵便受けです。
How should we contact you with an update?|状況が分かり次第どうご連絡しましょう？|Please send me a text message.|ショートメッセージをお願いします。
@歯科の予約変更
What do you need to change about your appointment?|予約のどこを変更したいですか？|I need to move it to next week.|来週に変更したいです。
We have Tuesday morning or Friday afternoon.|火曜の午前か金曜の午後が空いています。|Friday afternoon works better for me.|金曜の午後の方が都合がいいです。
What should we do with your original appointment?|元の予約はどうしましょう？|Please cancel it once the new one is confirmed.|新しい予約が確定したら取り消してください。
@近所の騒音
What's been keeping you awake lately?|最近何が原因で眠れないの？|I hear loud music from upstairs.|上の階から大きな音で音楽が聞こえるんだ。
How late does it usually last?|たいてい何時まで続くの？|Sometimes until well past midnight.|時には真夜中をかなり過ぎるまでだよ。
How will you bring it up politely?|どうやって丁寧に切り出す？|I'll ask if they could turn it down at night.|夜は音量を下げてもらえるか聞くつもり。
@待ち合わせに遅刻
Hey, where are you now?|ねえ、今どこにいるの？|I'm still on the train near Central.|まだセントラル駅の近くの電車の中だよ。
What's causing the delay?|遅れの原因は何？|The train stopped because of heavy rain.|大雨で電車が止まったんだ。
Should we wait for you before ordering?|注文する前に君を待っていようか？|Go ahead and order without me.|先に注文していて。
@地域のお祭り
What are the volunteers needed for?|何のためにボランティアが必要なの？|To guide visitors around the festival.|来場者を会場で案内するためだよ。
How do I sign up?|申し込み方法は？|Fill out the form on the town website.|町のサイトのフォームに記入して。
What should I bring on the day?|当日は何を持参すればいい？|Bring a hat and a bottle of water.|帽子と水を持ってきて。
@外食の会計
How was everything this evening?|今夜のお食事はいかがでしたか？|The soup was especially good.|特にスープがおいしかったです。
Would you like a single check?|お会計はご一緒ですか？|Could we pay separately, please?|別々に支払えますか？
How would you like to pay your share?|お客様の分は何でお支払いになりますか？|I'll use my credit card.|クレジットカードで払います。
@図書館のサービス
What kind of book are you looking for?|どんな本をお探しですか？|A guide to local birds for beginners.|初心者向けの地元の鳥の図鑑です。
All copies are out. What would you like to do?|すべて貸し出し中です。どうされますか？|Could you put one on hold for me?|1冊予約できますか？
How long can I keep it once I borrow it?|借りたらどのくらい借りていられますか？|You can keep it for two weeks.|2週間借りられます。
@困ったときの通訳
Why does that visitor look confused?|あの旅行者はなぜ困っているの？|She can't read the ticket machine instructions.|券売機の説明が読めないみたい。
What could we offer to do?|何をしてあげられそう？|We could explain how to buy a ticket.|切符の買い方を説明できそうだよ。
How will we know if she understood?|伝わったかどうかどうやって分かる？|We'll ask her to show us which button to press.|どのボタンを押すか示してもらおう。
#2級
@仕事の面接
What attracted you to this position?|この職種の何に魅力を感じましたか？|It combines my interest in travel with my language skills.|旅行への関心と語学力を両方生かせます。
Can you give an example of solving a problem for a guest?|宿泊客の問題を解決した例は？|I arranged a ride when a guest missed the last bus.|最終バスを逃した方の車を手配しました。
What would you like to learn in your first month?|最初の1か月で何を学びたいですか？|I'd like to master your reservation system.|こちらの予約システムを使いこなしたいです。
@仕事の締め切り
Why is the report taking longer than expected?|なぜ報告書が予定より遅れていますか？|We're still waiting for the latest sales figures.|最新の売上データがまだ届いていません。
Which part can you send me today?|今日送れるのはどの部分ですか？|I can send the introduction and the survey results.|導入部分と調査結果を送れます。
When do you expect to finish the entire report?|報告書全体の完成見込みはいつですか？|By Friday, provided the numbers arrive tomorrow.|明日数字が届けば金曜までです。
@近所で子育て
What's the biggest challenge for parents here?|この地域で子育てする上で最大の課題は？|Finding affordable care after school is difficult.|手頃な費用の放課後保育を見つけにくいことです。
Who could help organize an activity for the children?|誰が子どもの活動の企画に協力できそう？|Retired teachers in the neighborhood might volunteer.|近所の退職した先生が協力してくれるかもしれません。
How would you measure its success?|成果をどう測りますか？|I'd ask families whether their evenings have become easier.|夕方の負担が減ったか家族に聞きます。
@二重請求の相談
What seems unusual about this month's bill?|今月の請求のどこがおかしいですか？|The same meal appears to have been charged twice.|同じ食事代が2回請求されたようです。
What records do you have to support that?|裏付けになる記録はありますか？|I have the original receipt and a copy of the statement.|領収書の原本と明細の写しがあります。
What would you like us to do if we confirm the error?|誤りが確認できた場合のご希望は？|Please reverse the extra charge and email me confirmation.|重複分を取り消して確認メールをください。
@在宅勤務
What's the main benefit of working from home for you?|在宅勤務の一番の利点は？|I can spend the time I save commuting with my family.|通勤で浮いた時間を家族と過ごせます。
What do you miss about the office?|出社しなくなって寂しいことは？|I miss chatting with colleagues during breaks.|休憩中の同僚との雑談です。
What schedule would give you the best of both worlds?|両方の良さを生かせる勤務日程は？|I'd work on site twice a week and remotely otherwise.|週2日出社し、残りは在宅にします。
@飛行機の欠航
Why was your flight canceled?|なぜ飛行機が欠航したのですか？|The airline said a storm was approaching the airport.|空港に嵐が近づいているとのことです。
What's the earliest alternative they offered?|提案された一番早い代替便は？|They offered a flight leaving at dawn tomorrow.|明日の夜明けに出発する便です。
What arrangements do you still need to make tonight?|今夜まだ何を手配する必要がありますか？|I need to find a room near the terminal.|ターミナルの近くに部屋を探す必要があります。
@健康的な生活
What made you decide to change your routine?|生活習慣を変えようと思ったきっかけは？|I noticed I was spending most of the day sitting down.|一日の大半を座って過ごしていると気づきました。
How do you fit exercise into a busy day?|忙しい日にどう運動を取り入れていますか？|I get off one stop early and walk the rest of the way.|一駅手前で降りて残りを歩きます。
What keeps you motivated when you're tired?|疲れているときも続く理由は？|Having a friend join me makes it more enjoyable.|友達が一緒だと楽しくなるからです。
@地域の交通
Why might the village lose its evening bus service?|なぜ村の夜のバスがなくなりそうなのですか？|Too few people use it to cover operating costs.|利用者が少なく運行費を賄えません。
Who would be affected most by the cuts?|削減の影響が一番大きいのは誰？|Workers who finish late and don't drive would struggle.|仕事が遅く終わり運転しない人が困ります。
What alternative could the village try?|村が試せる代替案は？|It could run a smaller bus that people book in advance.|事前予約制の小型バスを走らせる方法があります。
@食品ロス
Why do you often throw away fresh vegetables?|なぜよく生野菜を捨ててしまうの？|I buy more than I can use when they're on sale.|特売だと使い切れない量を買うからです。
What could you do before going shopping?|買い物に行く前にできることは？|I could check the fridge and plan meals around what's left.|冷蔵庫を見て残り物を基に献立を考えます。
How would you know whether your plan was working?|計画の効果をどう確かめますか？|I'd compare the amount I throw away each week.|毎週捨てる量を比べます。
@川の環境を守る
What has changed since more visitors started fishing here?|釣り客が増えて何が変わりましたか？|We've seen more litter along the riverbank.|川岸のごみが増えました。
How could we help visitors protect the river?|旅行者にも川を守ってもらうには？|We could hand out reusable bags and explain the local rules.|再利用できる袋を配り地域のルールを説明できます。
Why should local shops get involved?|地元のお店も参加すべき理由は？|A clean river attracts visitors who support their businesses.|きれいな川が店の支えとなる観光客を呼ぶからです。
#準1級
@会議で意見が割れたら
What's at the heart of the disagreement over opening hours?|営業時間の意見対立の核心は？|Customers want flexibility, whereas staff need predictable shifts.|客は柔軟さを求め、従業員には予測できるシフトが必要です。
What compromise could we test without making a permanent commitment?|恒久的に変えずに試せる妥協案は？|We could extend Friday hours for a month using volunteers.|希望者を募り1か月だけ金曜の営業を延ばせます。
Which figures would justify continuing the trial?|試行の継続を裏付ける数字は？|Extra revenue should exceed the additional staffing costs.|増収が人件費の増加分を上回ることです。
@転職を相談する
What makes you hesitate about accepting the offer?|内定を受けるのをためらう要因は？|The salary is attractive, but relocation would disrupt our family life.|給与は魅力的ですが転居が家族の生活を乱します。
What might persuade you to accept without relocating?|引っ越さずに受けるとしたら条件は？|I'd consider it if I could commute just twice a month.|通勤が月2回だけなら検討します。
How will you raise this with the recruiter?|採用担当者にどう切り出しますか？|I'll express my enthusiasm before asking how flexible the policy is.|意欲を伝えてから制度の柔軟性を尋ねます。
@部屋の修理を交渉
Why do you think the leak hasn't been fixed properly?|水漏れがきちんと直っていないと思う理由は？|The stain reappears whenever it rains, despite the recent repairs.|修理後も雨のたびに染みが再発するからです。
What evidence could you provide to establish a timeline?|経過を示すどんな証拠がありますか？|I've kept dated photos and every email I sent the landlord.|日付入りの写真と家主宛てのメールをすべて保存しています。
What specific commitment are you seeking from the landlord?|家主に具体的に何を約束してほしいですか？|I'd like a written schedule for an inspection and follow-up repairs.|点検と追加修理の日程を書面でほしいです。
@親の暮らしを支える
Why is your father reluctant to move closer to you?|お父さんが近くに越したがらないのはなぜ？|Moving would mean giving up the support network he's built over decades.|長年築いた支え合いの輪から離れることになるからです。
How could you help without undermining his independence?|自立を損なわずにどう助けられますか？|I could arrange grocery deliveries on the days he chooses.|本人が選んだ日に食料品の配達を手配できます。
Who should have the final say in these arrangements?|最終的に誰が決めるべきでしょう？|My father should, since it's his daily life we're discussing.|本人の日々の暮らしのことなので父です。
@旅行の口コミ
What made you suspicious of the hotel's glowing reviews?|高評価の口コミを疑ったきっかけは？|Several supposedly independent reviewers used almost identical wording.|別人のはずの何人もがほぼ同じ言い回しを使っていました。
How did you check whether the photos were representative?|写真が実態を反映するかどう調べましたか？|I compared official images with recent photos uploaded by guests.|公式写真と最近の宿泊客の投稿写真を比べました。
Which feature ultimately determined where you stayed?|結局何が宿選びの決め手でしたか？|Reliable step-free access mattered most to my travel companion.|同行者には確実に段差なく移動できることが最重要でした。
@保護者面談
What pattern have you noticed in my daughter's participation?|娘の授業参加にどんな傾向がありますか？|She contributes in pairs but rarely speaks in front of the entire class.|ペアでは発言しますが全体の前ではほとんど話しません。
What small adjustment could you make in class next week?|来週の授業でできる小さな工夫は？|I could give her a minute to rehearse with a partner first.|まず相手と1分練習する時間を設けられます。
When should we meet again to discuss her progress?|経過を話すためにいつまた会いましょう？|Let's review things after the next round of presentations.|次の発表が一通り終わったら振り返りましょう。
@写真とプライバシー
Why are you uncomfortable with posting the group photo publicly?|集合写真の一般公開に抵抗があるのはなぜ？|Some people agreed to be photographed but never agreed to publication.|撮影には同意しても公開には同意していない人がいます。
How could we share it while limiting the audience?|見る人を限定して共有する方法は？|We could send a private link to participants who opt in.|希望する参加者だけに非公開リンクを送れます。
What if someone later withdraws permission?|後で誰かが許可を取り消したら？|We should remove the original and ask before sharing a revised version.|元の写真を消して編集版の共有前に確認しましょう。
@災害後の助け合い
What's preventing some residents from attending the community meeting?|住民の一部が集会に出られない理由は？|The bridge closure has left several households cut off from the hall.|橋の通行止めで会場へ行けない世帯があります。
How can we include residents without internet access in the discussion?|ネットのない住民も議論に参加できる方法は？|We can collect their comments by phone before the meeting.|集会前に電話で意見を集められます。
How will residents know their concerns were considered?|意見が検討されたと住民にどう伝えますか？|We'll distribute a summary explaining how each concern was addressed.|各意見への対応を説明した要約を配布します。
@異文化の誤解
Why did your host interpret your silence as disagreement?|なぜ相手はあなたの沈黙を反対と受け取ったの？|She expected an immediate response, while I was looking for the right words.|相手は即答を期待し、私は言葉を探していました。
How could you signal that you need a moment to think?|考える時間が必要だとどう示せますか？|I could say, “Let me think that over for a moment.”|「少し考えさせてください」と言えます。
What broader lesson did you take away from the experience?|この経験から得た広い教訓は？|It's worth checking intentions before drawing conclusions about behavior.|行動から判断する前に意図を確かめる価値があります。
@観光と暮らし
Why has the rise in tourism divided the village?|観光客の増加でなぜ村の意見が割れたの？|Shops benefit from higher sales, but residents face noise and congestion.|店は売上が増えますが住民は騒音と混雑に直面します。
How could we reduce pressure on the busiest trail?|一番混む遊歩道の負担をどう減らせますか？|We could offer guided walks on alternative routes at peak times.|繁忙時に別ルートのガイドツアーを提供できます。
Whose views might be missing from a survey of business owners?|事業主向けの調査で抜け落ちそうなのは誰の声？|Tenants who live near the trail may be underrepresented.|遊歩道近くの賃貸住民の声が十分に反映されないかもしれません。
#1級
@家計と物価のニュース
Why might falling inflation bring little immediate relief to households?|インフレ率が下がってもすぐに家計が楽にならないのはなぜ？|Prices may still be rising, albeit at a slower pace, while wages lag behind.|物価は緩やかでも上昇を続け賃金が追いつかないことがあるからです。
Which households would a uniform price index tend to misrepresent?|一律の物価指数が実態を捉えにくいのはどんな世帯？|Those whose budgets are disproportionately devoted to essentials that have surged in price.|値上がりした必需品が支出の大半を占める世帯です。
What comparison would reveal whether our own purchasing power has recovered?|自分たちの購買力の回復をどう比較すれば分かる？|I'd track our disposable income against the cost of the same basket of goods over time.|同じ品目の購入費用と可処分所得の推移を比べます。
@職場のAI利用
What's the flaw in judging our new writing tool solely by time saved?|新しい文章作成ツールを時短だけで評価する欠点は？|That overlooks the effort required to verify claims and rectify subtle inaccuracies.|主張の検証や微妙な誤りの訂正に要する労力を見落とします。
How would you isolate the tool's effect from differences in staff experience?|経験差とツールの効果をどう切り分けますか？|Have each employee complete comparable tasks with and without it, varying the order.|各自が同等の作業を使用時と不使用時で順序を変えて行います。
Where should accountability lie when an inaccurate draft reaches a client?|誤った原稿が顧客に届いた際の責任はどこにあるべき？|The team approving publication must remain accountable, regardless of how the draft was generated.|作成方法によらず公開を承認するチームが責任を負うべきです。
@町の再開発を議論
Why might restoring the market undermine the very character we're trying to preserve?|市場の再生が守りたい個性を損ない得るのはなぜ？|Higher rents could displace the independent traders who give the market its identity.|賃料上昇で市場の個性を作る個人商店が追い出される恐れがあります。
What provision would help existing traders remain after renovation?|改修後も既存の店が残れるようにする条件は？|I'd negotiate phased rent increases tied to a transparent affordability benchmark.|明確な負担可能性の指標に連動した段階的な値上げを交渉します。
What would count as evidence of displacement beyond outright closures?|閉店以外で立ち退き圧力を示す証拠は？|A shift toward shorter leases and involuntary relocations would warrant scrutiny.|契約の短期化や不本意な移転の増加は精査に値します。
@医療情報を読み解く
The headline claims a habit doubles a risk. What context is missing?|ある習慣でリスクが倍になるとの見出しに欠けている情報は？|Without the baseline rate, we can't judge the absolute size of the increase.|元の発生率がないと絶対的な増加幅は判断できません。
Why can't we infer causation from this particular survey?|この調査から因果関係を推論できない理由は？|An unmeasured factor could plausibly influence both the habit and the outcome.|未測定の要因が習慣と結果の双方に影響している可能性があります。
What would you ask the journalist to disclose about the sample?|標本について記者に明らかにしてほしいことは？|I'd ask how participants were recruited and which groups were excluded.|参加者の募集方法と除外された集団を尋ねます。
@学校での公平な評価
Why might identical homework rules produce unequal outcomes?|同じ宿題の規則が不平等な結果を生むのはなぜ？|They assume comparable access to quiet study space and support outside school.|自習環境や家庭での支援が同程度だと想定しているからです。
How could we preserve academic standards while allowing flexibility?|柔軟性を持たせながら学習水準を保つには？|Keep the assessment criteria consistent while permitting different ways to demonstrate mastery.|評価基準を統一しつつ習得を示す方法を複数認めます。
What unintended consequence of optional extensions should we watch for?|任意の期限延長で注意すべき意図しない結果は？|Students who fear being stigmatized may avoid requesting the very support they need.|偏見を恐れる生徒が必要な支援を求めなくなるかもしれません。
@スマホと子どもの自立
What tension underlies our disagreement about tracking our teenager's location?|子どもの位置情報を追跡するかで意見が割れる背景は？|Our desire for reassurance conflicts with her growing need for autonomy.|親の安心感と本人の自立への欲求がぶつかっています。
How could we make the arrangement genuinely consensual?|本人が心から納得する取り決めにするには？|She should help define when sharing is appropriate and be able to revisit the agreement.|共有の条件を本人も決め、後から見直せるようにします。
Under what circumstances would you reconsider continuous tracking?|常時追跡を再検討するのはどんな場合ですか？|If occasional check-ins proved sufficient, constant monitoring would be hard to justify.|時々の連絡で十分なら常時監視は正当化しにくいです。
@ご近所の防音対策
What assumption makes the proposal to ban all evening events questionable?|夜の催しを全面禁止する案の疑わしい前提は？|It presumes that every gathering generates comparable levels of disturbance.|どんな集まりも同程度の迷惑を生むと想定しています。
How would you distinguish a recurring nuisance from an isolated incident?|繰り返す迷惑行為と一度限りの事例をどう区別しますか？|I'd compare dated complaints from multiple households against the venue's event calendar.|複数世帯の日付入り苦情と会場の日程を照合します。
What narrower policy might command broader support?|もっと対象を絞って広い支持を得られそうな方針は？|Restrict amplified outdoor sound after an agreed hour while allowing quiet activities.|静かな活動は認め、合意した時刻以降の屋外の拡声音を制限します。
@地域の伝統を伝える
Why are some elders wary of turning the festival into a tourist attraction?|祭りの観光化を警戒する年長者がいるのはなぜ？|They fear its communal significance will be eclipsed by its commercial appeal.|商業的魅力が共同体にとっての意義を覆い隠すことを恐れています。
Who should determine which ceremonies visitors may observe?|見学できる儀式は誰が決めるべき？|The people who maintain the tradition should retain authority over access.|伝統を守る人々が見学の決定権を持つべきです。
How could tourism revenue reinforce continuity across generations?|観光収入を世代間の継承にどう生かせますか？|A designated share could fund apprenticeships with local craftspeople.|一定割合を地元の職人から学ぶ研修の費用に充てられます。
@働き方と介護の両立
Why might a generous leave policy have surprisingly low uptake?|手厚い休暇制度の利用率が意外と低い理由は？|Employees may anticipate informal career penalties despite formal guarantees.|制度上の保障があっても暗黙の不利益を予想する人がいるからです。
Which managerial practice could counter that perception most directly?|その認識を直接変えられる管理職の行動は？|Senior managers could take leave themselves and openly discuss their return to work.|幹部が自ら休暇を取り、復職について率直に話せます。
How could we assess whether taking leave actually affects promotion prospects?|休暇取得が昇進に影響するかどう評価できますか？|Compare subsequent promotions among employees with similar roles and prior performance.|同じような職務と過去の成績の社員同士でその後の昇進を比べます。
@川の保全計画
Fish numbers rose after the cleanup. Why reserve judgment about its impact?|清掃後に魚が増えました。効果の判断を保留するのはなぜ？|Seasonal migration could account for the increase even in the absence of intervention.|何もしなくても季節的な回遊で増加を説明できる可能性があります。
What comparison would make the causal claim more persuasive?|因果関係の主張をより説得的にする比較は？|Track similar rivers without cleanups over the same period and compare trends.|清掃しなかった似た川を同じ期間調べて傾向を比べます。
How would you communicate the remaining uncertainty to residents?|残る不確実性を住民にどう伝えますか？|I'd present the range of plausible effects and explain which assumptions drive the estimates.|あり得る効果の幅を示し推定を左右する前提を説明します。
#入門
@あいさつ
Good morning!|おはよう！|Good morning, Tom!|おはよう、トム！
How are you?|げんき？|I'm fine, thanks.|げんきだよ、ありがとう。
See you tomorrow!|また あした！|Bye, Tom!|じゃあね、トム！
@すきないろ
What color do you like?|なにいろが すき？|I like blue.|あおが すき。
Is your bag blue?|かばんも あおいの？|No, it's pink.|ううん、ピンクだよ。
Where's your bag?|かばんは どこ？|On my chair.|いすの うえだよ。
@どうぶつ
What's that?|あれは なに？|It's a rabbit.|うさぎだよ。
Can it jump?|ジャンプ できる？|Yes, it can.|うん、できるよ。
What does it eat?|なにを たべるの？|It eats grass.|くさを たべるよ。
@かずあそび
Let's count!|かぞえてみよう！|One, two, three!|いち、に、さん！
What comes after three?|さんの つぎは？|Four comes next.|つぎは よんだよ。
How many fingers on one hand?|かたての ゆびは なんぼん？|Five fingers!|ごほんだよ！
@おやつのじかん
Do you like bananas?|バナナは すき？|I love bananas!|バナナは だいすき！
How many bananas?|バナナは いくつ？|One, please.|ひとつ おねがい。
Here you are.|はい、どうぞ。|Thank you!|ありがとう！
@あそぼう
What can we play?|なにを して あそぼうか？|Let's play tag!|おにごっこを しよう！
Who's it?|だれが おに？|I'm it!|わたしが おにだよ！
Are you ready?|じゅんびは いい？|I'm ready!|いいよ！
@がっこうのもちもの
What's in your bag?|かばんの なかには なにが ある？|My pencils.|えんぴつだよ。
How many pencils?|えんぴつは なんぼん？|Two pencils.|にほんだよ。
Can I borrow one?|いっぽん かしてくれる？|Here you go.|はい、どうぞ。
@おてんき
Is it sunny?|はれている？|No, it's snowing.|ううん、ゆきが ふっているよ。
Are you cold?|さむい？|A little.|すこしね。
Where are your gloves?|てぶくろは どこ？|In my pocket.|ポケットの なか。
@ミャウルとそらへ
Can you fly?|そらを とべる？|Yes, I can fly!|うん、とべるよ！
What do you see?|なにが みえる？|A big cloud!|おおきな くも！
Where are we going?|どこに いくの？|To the river.|かわに いくよ。
@おやすみ
Are you sleepy?|ねむい？|Very sleepy.|とても ねむいよ。
Where's your bed?|ベッドは どこ？|In my room.|へやの なかだよ。
Good night!|おやすみ！|Good night, Mom!|おやすみ、おかあさん！`;
export const lessons=scripts.slice(1).split('\n#').map((text,level)=>{
  const [name,...blocks]=text.split('\n@');
  return {name,scenes:blocks.map((block,scene)=>{
    const [title,...lines]=block.split('\n');
    const items=lines.map((line,i)=>{
      const [question,meaning,reply,translation]=line.split('|');
      return {question,meaning,reply,translation,id:[level,scene,i].join('.')};
    });
    return {title,items};
  })};
});
// A short encounter per resident. Keep school bookmarks separate from village visits.
const workScripts=`@flowers|花束をえらぼう
Who are the flowers for?|お花は だれに あげるの？|They're for my mom.|お母さんに あげるよ。
Which flowers does she like?|どの お花が すき？|She loves pink roses.|ピンクの バラが だいすきだよ。
How should I wrap them?|どんなふうに つつもうか？|In white paper, please.|白い かみで おねがい。
@bread|焼きたてのパン
Can you smell the bread?|パンの においが する？|Yes, it smells great!|うん、いい におい！
Which loaf would you like?|どの パンに する？|The round one, please.|まるいのを おねがい。
How many slices do you need?|なんまいに 切る？|Six slices, please.|6まいに してね。
@wood|巣の屋根を直そう
What needs fixing?|どこを なおすの？|The roof of my nest.|巣の やねだよ。
What happened to it?|どうしたの？|The wind blew it off.|風で とんじゃったんだ。
Which tool can you pass me?|どの どうぐを わたせる？|Here's a hammer.|はい、かなづちだよ。
@farm|畑のお手伝い
What shall we plant today?|きょうは なにを うえようか？|Let's plant carrots.|にんじんを うえようよ。
Where should we plant them?|どこに うえようか？|In that sunny spot.|あの 日あたりの いいところ。
When can you water them?|いつ 水を あげられる？|Every morning before school.|毎朝 学校へ 行くまえに。
@forest|小さな苗木
What kind of tree is this?|これは なんの 木かな？|It's a pine tree.|まつの 木だよ。
What lives in those branches?|あの えだに なにが すんでる？|A family of owls.|フクロウの かぞくだよ。
How do we protect their nest?|どうやって 巣を まもろうか？|Let's keep our distance.|はなれて 見ようよ。
@vet|子犬の診察
What's wrong with your puppy?|子いぬは どうしたの？|He hurt his paw.|足を けがしたの。
When did it happen?|いつ けがを したの？|This morning on our walk.|けさの さんぽの ときだよ。
What's your puppy's name?|子いぬの 名前は？|His name is Max.|マックスだよ。
@photo|鳥の写真
What do you want to photograph?|なにを とりたい？|That bird on the branch.|えだに いる あの鳥だよ。
Where should I stand?|どこに 立てば いい？|Next to the big rock.|大きな 岩の よこだよ。
Why do we have to be quiet?|どうして しずかに するの？|We might scare the bird.|鳥が びっくりするから。
@fish|川魚のおはなし
What can you catch with your feet?|足で なにを つかまえられる？|I can catch a fish!|魚を とれるよ！
Where do you go fishing?|どこで 魚を とるの？|At the bend in the river.|川が まがっている ところだよ。
How will you carry it home?|どうやって 家へ はこぶの？|I'll hold it with my feet.|足で つかむよ。
@cafe|カフェでひと休み
What would you like to drink?|なにを のむ？|A cup of tea, please.|こうちゃを ください。
Hot or iced?|あたたかいのと つめたいの、どっち？|Iced, please.|つめたいのを おねがい。
Where would you like to sit?|どこに すわる？|By the window, please.|まどの そばが いいな。
@art|夕焼けの絵
What are you painting?|なにを かいてるの？|I'm painting the sunset.|夕やけを かいてるよ。
Which colors make orange?|なにいろを まぜると オレンジになる？|Red and yellow.|赤と 黄色だよ。
Where shall we hang the picture?|絵を どこに かざろうか？|Above the fireplace.|だんろの 上にしよう。
@stars|星をさがそう
What can you see through the telescope?|ぼうえんきょうで なにが 見える？|I can see the moon.|月が 見えるよ。
How many stars can you count?|星は いくつ かぞえられる？|At least twenty!|すくなくとも 20こ！
When shall we meet again?|つぎは いつ 会おうか？|Tomorrow night sounds good.|あしたの 夜が いいな。
@tailor|小さなマント
What can I make for you?|なにを つくろうか？|A cape for flying, please.|空を とぶときの マントを おねがい。
What color should it be?|なにいろに する？|Light blue, like the sky.|空みたいな 水いろ。
How does it fit?|大きさは どう？|It fits just right!|ぴったりだよ！
@weather|空の天気予報
Which way is the wind blowing?|風は どっちに ふいてる？|It's blowing east.|東に ふいてるよ。
What do those dark clouds mean?|あの 黒い 雲は なにの しるし？|It might rain soon.|もうすぐ 雨かも。
Where will you take shelter?|どこで 雨やどり する？|Under the roof of my nest.|巣の やねの 下だよ。
@honey|はちみつ作り
What do bees make?|みつばちは なにを つくる？|They make honey.|はちみつだよ。
What does it taste like?|どんな あじ？|It's very sweet.|とっても あまいよ。
How do you use it at home?|家では どうやって つかう？|I put it on toast.|トーストに ぬるよ。
@fruit|りんごを買おう
Which fruit would you like?|どの くだものが いい？|Those green apples, please.|あの 青りんごを ください。
How many apples shall I pack?|りんごを いくつ つつもうか？|Just two, please.|2こだけ おねがい。
What are you going to make?|なにを つくるの？|An apple pie.|アップルパイだよ。
@mail|空の配達便
What are you delivering?|なにを とどけるの？|A letter for my friend.|友だちへの 手紙だよ。
Which house is it going to?|どの 家に とどけるの？|The one with the red roof.|赤い やねの 家だよ。
How will you get there?|どうやって そこまで 行くの？|I'll fly over the hill.|おかを こえて とんでいくよ。
@cook|スープを作ろう
What's on the menu today?|きょうの メニューは なに？|We're making soup.|スープを つくるよ。
What should we add first?|さいしょに なにを いれようか？|Let's add some onions.|たまねぎを いれよう。
How does the soup taste?|スープの あじは どう？|It needs a little salt.|もうすこし しおが いるね。
@books|本を借りよう
What do you like to read about?|なにに ついての 本が すき？|I like books about birds.|鳥の 本が すき。
Do you have your library card?|図書カードを もってる？|Yes, it's in my bag.|うん、かばんに あるよ。
When will you bring the book back?|いつ 本を かえす？|I'll return it on Friday.|金よう日に かえすよ。`;
export const workScenes=Object.fromEntries(workScripts.slice(1).split('\n@').map(block=>{
  const [header,...lines]=block.split('\n'),[trade,title]=header.split('|');
  const items=lines.map((line,i)=>{
    const [question,meaning,reply,translation]=line.split('|');
    return {question,meaning,reply,translation,id:'work.'+trade+'.'+i};
  });
  return [trade,{title,items}];
}));
const itemIds=new Set([...lessons.flatMap(l=>l.scenes),...Object.values(workScenes)].flatMap(s=>s.items.map(i=>i.id)));
export function encounter(h,fish){
  // Family chats use existing practice IDs, so a second visit cannot
  // earn a second feather for the same line or move the course bookmark.
  if(h.role){
    const scenes=h.slot?[1,8,2,5,3,4,6,7]:[0,7,4,9];
    return lessons[8].scenes[scenes[(h.homeIndex+h.slot-1+scenes.length)%scenes.length]];
  }
  const scene=workScenes[h.trade];
  if(h.trade!=='fish'||!fish)return scene;
  const salmon=fish.type==='salmon';
  const first={...scene.items[0],question:'What kind of fish are you carrying?',meaning:'はこんでいるのは なんの 魚？',
    reply:salmon?"It's a salmon.":"It's a black bass.",translation:salmon?'サケだよ。':'ブラックバスだよ。'};
  return {...scene,items:[first,...scene.items.slice(1)]};
}
// Lesson numbers also identify saved answers. Keep the original 0–7
// in place and use this table for the order shown in the picker.
export const courses=[
  {name:'小学生向け',hint:'あいさつ・いろ・どうぶつ',levels:[8]},
  {name:'中学生向け',hint:'自己紹介・買い物・道案内',levels:[0,1,2]},
  {name:'高校生向け',hint:'旅行・留学・身近な社会問題',levels:[3,4,5]},
  {name:'大学生・社会人向け',hint:'仕事・交渉・意見交換',levels:[6,7]}
];
const courseOf=level=>courses.find(c=>c.levels.includes(level));
export const abilities=[
  ['stars',3,'星の羽','飛んだあとに金色の羽がきらめく'],
  ['river',10,'川の目','近くを泳ぐ魚に光の輪がつく'],
  ['travel',30,'風の道','入ったことのある家の庭へ移動できる']
];
const slot='miaowl-language-v1';
const valid=(n,a)=>Number.isInteger(n)&&n>=0&&n<a.length?n:0;
export class Notebook{
  constructor(raw){
    let d;
    try{d=JSON.parse(raw)}catch{}
    d=d||{};
    this.level=valid(d.level,lessons);
    this.scene=valid(d.scene,lessons[this.level].scenes);
    this.mode=valid(d.mode,['reply','listen','build']);
    this.index=valid(d.index,[0,1,2]);
    this.started=d.started===true||(d.started===undefined&&lessons[this.level]&&d.level===this.level);
    this.bookmarks=lessons.map((l,i)=>({
      scene:valid(d.bookmarks?.[i]?.scene,l.scenes),
      index:valid(d.bookmarks?.[i]?.index,[0,1,2])
    }));
    this.recent=courses.map((c,i)=>c.levels.includes(d.recent?.[i])?d.recent[i]:c.levels[0]);
    if(this.started)this.remember();
    this.solved=new Set(Array.isArray(d.solved)?d.solved.filter(id=>itemIds.has(id)):[]);
    this.visited=new Set(Array.isArray(d.visited)?d.visited.filter(n=>Number.isInteger(n)&&n>=0):[]);
    this.enabled={};
    for(const [key,min] of abilities)this.enabled[key]=this.solved.size>=min&&d.enabled?.[key]===true;
  }
  save(){
    if(this.started)this.remember();
    try{
      localStorage.setItem(slot,JSON.stringify({...this,solved:[...this.solved],visited:[...this.visited]}));
      this.unsaved=false;
    }catch{this.unsaved=true}
  }
  remember(){
    this.bookmarks[this.level]={scene:this.scene,index:this.index};
    this.recent[courses.indexOf(courseOf(this.level))]=this.level;
  }
  selectLevel(level){
    if(!Number.isInteger(level)||!lessons[level])return;
    if(this.started)this.remember();
    this.level=level;this.started=true;
    this.scene=this.bookmarks[level].scene;
    this.index=this.bookmarks[level].index;
    this.save();
  }
  progress(course){
    let solved=0,total=0;
    for(const id of course.levels)for(const scene of lessons[id].scenes)for(const item of scene.items){
      total++;
      if(this.solved.has(item.id))solved++;
    }
    return {solved,total};
  }
  advance(){
    const levels=courseOf(this.level).levels;
    if(++this.index===3){
      this.index=0;
      if(++this.scene===lessons[this.level].scenes.length){
        this.scene=0;
        const next=levels[levels.indexOf(this.level)+1];
        if(next===undefined){this.save();return false}
        this.selectLevel(next);
        return true;
      }
    }
    this.save();return true;
  }
  solve(item){
    if(!itemIds.has(item.id)||this.solved.has(item.id))return false;
    this.solved.add(item.id);this.save();
    return true;
  }
  visit(i){if(!this.visited.has(i)){this.visited.add(i);this.save()}}
  toggle(key){
    if(!abilities.some(([id,n])=>key===id&&this.solved.size>=n))return;
    this.enabled[key]=!this.enabled[key];this.save();
  }
}
export function chunks(line){
  const words=line.split(' '),size=Math.ceil(words.length/8),tokens=[];
  for(let i=0;i<words.length;i+=size)tokens.push(words.slice(i,i+size).join(' '));
  return tokens;
}
function shuffled(items,ensureDifferent=false){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[j],a[i]]=[a[i],a[j]];
  }
  if(ensureDifferent&&a.length>1&&a.every((v,i)=>v===items[i]))a.push(a.shift());
  return a;
}
const $=id=>document.getElementById(id);
function button(label,act,cls=''){
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.className=cls;b.onclick=act;return b;
}
function options(id,entries,index,act){
  const menu=$(id);
  menu.replaceChildren(...entries.map((name,i)=>new Option(name,i)));
  menu.selectedIndex=index;
  menu.onchange=()=>act(menu.selectedIndex);
}
const modes=['会話','聞き取り','並べ替え'];
const voiceSlot='miaowl-lesson-voices-1';
const roles={woman:'大人・女性',man:'大人・男性',girl:'女の子',boy:'男の子'};
export function castLine(text,person,choice='auto'){
  const role=choice==='auto'?person?.voice||'woman':choice;
  const clip=characterSpeech[role]?.[text];
  if(!clip)return {clip:speech[text],pitch:choice==='bright'?1.1:choice==='low'?.91:1};
  const seed=choice==='auto'&&person?[...person.who].reduce((n,v)=>n*7+v.charCodeAt(0),0):0;
  const pitch=seed?1+((seed%7)-3)*.009:1;
  return {clip,pitch,role};
}
export function englishVoices(list){
  return list.filter(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang));
}
const tradeIcons={flowers:'💐',bread:'🥖',wood:'🔨',farm:'🥕',forest:'🌲',vet:'🐾',photo:'📷',fish:'🐟',cafe:'☕',art:'🎨',stars:'🔭',tailor:'🧵',weather:'🌤️',honey:'🍯',fruit:'🍎',mail:'✉️',cook:'🍲',books:'📚'};
export class English{
  constructor(game,houses){
    let raw;
    try{raw=localStorage.getItem(slot)}catch{}
    this.book=new Notebook(raw);this.game=game;this.houses=houses;this.el=$('lesson');
    this.tts=window.speechSynthesis;
    let prefs;
    try{prefs=JSON.parse(localStorage.getItem(voiceSlot))}catch{}
    this.voices={cast:true,meowl:true,askVoice:prefs?.cast?prefs.askVoice:'auto',replyVoice:prefs?.meowl?(prefs.replyVoice??'meowl'):'meowl',auto:prefs?.auto!==false};
    const save=()=>{try{localStorage.setItem(voiceSlot,JSON.stringify(this.voices))}catch{}};
    const refresh=()=>{
      this.localVoices=englishVoices(this.tts?.getVoices()||[]);
      for(const id of ['askVoice','replyVoice']){
        const list=$(id);
        const cast=id==='askVoice'?[new Option(this.autoLabel(),'auto'),...Object.entries(roles).map(([key,label])=>new Option(label,key))]:[new Option('子ども','meowl')];
        list.replaceChildren(...cast,new Option('標準',''),new Option('明るめ','bright'),new Option('低め','low'),
          ...this.localVoices.map(v=>new Option(v.name+' ('+v.lang+')',v.voiceURI)));
        list.value=this.voices[id];
        if(list.selectedIndex<0)list.selectedIndex=0;
      }
    };
    refresh();
    this.tts?.addEventListener?.('voiceschanged',refresh);
    for(const id of ['askVoice','replyVoice'])$(id).onchange=()=>{
      this.voices[id]=$(id).value;save();
      // Never give away the answer when previewing a voice.
      const preview=id==='replyVoice'&&this.voices.replyVoice==='meowl'?"Hi! Let's play together!":this.current.question;
      this.say(id==='replyVoice'&&this.solved?this.current.reply:preview,1,id);
    };
    $('autoRead').checked=this.voices.auto;
    $('autoRead').onchange=()=>{
      this.voices.auto=$('autoRead').checked;save();
      if(!this.voices.auto)this.silence();
      else if(this.solved)this.say(this.current.reply,1,'replyVoice');
      else this.say(this.current.question);
    };
    $('leaveLesson').onclick=()=>this.el.close();
    $('rewards').onclick=()=>this.panel(!this.showingRewards);
    $('villagers').onclick=()=>this.panel(false,false,!this.directory);
    $('changeCourse').onclick=()=>this.chooseCourse();
    $('resumeCourse').onclick=()=>this.startLevel(this.book.level);
    $('listenAgain').onclick=()=>this.say(this.current.question);
    $('sayAnswer').onclick=()=>this.say(this.current.reply,1,'replyVoice');
    $('slower').onclick=()=>this.say(this.current.question,.68);
    $('meaning').onclick=()=>{
      $('questionText').hidden=false;
      $('jpText').hidden=!$('jpText').hidden;
      $('meaning').textContent=$('jpText').hidden?'日本語ヒント':'ヒントを隠す';
    };
    this.el.addEventListener('close',()=>{
      this.silence();this.game.lastUI=-1;
      if(this.solved)this.advance();
      if(this.locked&&document.visibilityState==='visible'&&!$('keySettings').open&&$('overlay').classList.contains('hidden'))game.follow.captureOnStart();
    });
    this.el.addEventListener('keydown',e=>{
      if(e.code==='Escape'||e.target.tagName==='SELECT'||e.repeat)return;
      const n=Number(e.key);
      if(this.directory||this.choosing||this.showingRewards||!(Number.isInteger(n)&&n>=1&&n<=3)||this.book.mode===2)return;
      e.preventDefault();$('replies').children[n-1]?.click();
    });
  }
  autoLabel(){
    return '自動・'+({woman:'女性',man:'男性'}[this.speaker?.voice]||roles[this.speaker?.voice]||'村人に合わせる');
  }
  silence(){
    if(this.playing){this.playing.pause();this.playing=null}
    if(this.speech){this.speech=null;this.tts?.cancel()}
  }
  say(text,rate=1,id='askVoice'){
    this.silence();
    const note=$('voiceNote');
    if(!this.game.sfx.enabled){
      note.textContent='消音中です。ゲームの音をオンにすると読み上げを使えます。';
      $('questionText').hidden=false;return;
    }
    note.textContent='';
    const choice=$(id).value,selected=this.localVoices.find(v=>v.voiceURI===choice);
    const {clip,pitch}=castLine(text,this.speaker,choice);
    const unavailable=()=>{
      note.textContent='再生できませんでした。「聞く」で再試行できます。';
      $('questionText').hidden=false;
    };
    const speak=(voice,fallback)=>{
      if(!voice||!window.SpeechSynthesisUtterance)return fallback();
      try{
        const u=this.speech=new SpeechSynthesisUtterance(text);
        u.voice=voice;u.lang=voice.lang;u.rate=rate;u.pitch=pitch;
        u.onend=()=>{if(this.speech===u)this.speech=null};
        u.onerror=()=>{if(this.speech===u){this.speech=null;fallback()}};
        this.tts.speak(u);
      }catch{this.speech=null;fallback()}
    };
    const recorded=()=>{
      const audio=this.playing=new Audio('data:audio/ogg;base64,'+clip);
      // Slow practice keeps the selected character recording.
      audio.preservesPitch=rate!==1||pitch===1;
      audio.playbackRate=rate===1?pitch:rate;
      audio.play().catch(()=>{
        if(this.playing!==audio)return;
        this.playing=null;
        if(selected)unavailable();else speak(this.localVoices[0],unavailable);
      });
    };
    if(selected)speak(selected,recorded);else recorded();
  }
  open(choose=false,host=null){
    if(this.el.open)return;
    this.host=host;
    if(host)this.prepareVisit(host);
    this.locked=!!document.pointerLockElement;
    if(this.locked)document.exitPointerLock();
    this.choosing=!host&&(choose||!this.book.started);
    this.el.showModal();
    this.panel(false,true);
  }
  prepareVisit(host){
    this.host=host;
    this.work=encounter(host,this.game.held);
    this.step=Math.max(0,this.work.items.findIndex(q=>!this.book.solved.has(q.id)));
    this.choosing=this.solved=false;
  }
  panel(rewards,opening=false,directory=false){
    this.silence();
    this.directory=directory;
    this.showingRewards=rewards;
    $('lessonBody').scrollTop=0;
    $('directory').hidden=!directory;
    $('villagers').textContent=directory?'戻る':'村人名簿';
    $('coursePicker').hidden=directory||rewards||!this.choosing;
    $('lessonMain').hidden=directory||rewards||this.choosing;$('perks').hidden=!rewards;
    $('rewards').textContent=rewards?(this.choosing?'レベルに戻る':'会話に戻る'):'特典を選ぶ';
    this.count();
    if(directory)this.roster();
    else if(rewards)this.perks();
    else if(this.choosing)this.renderCourses();
    else if(opening)this.question();
    else if(!this.solved&&this.voices.auto)this.say(this.current.question);
  }
  chooseCourse(){
    if(this.solved)this.advance();
    this.host=null;
    this.choosing=true;
    this.panel(false);
  }
  roster(){
    const g=this.game,near=g.nearHost(),busy=g.dip>0;
    const done=h=>workScenes[h.trade].items.filter(q=>this.book.solved.has(q.id)).length;
    const trades=[...new Map(this.houses.map(h=>[h.trade,h])).values()];
    const total=trades.reduce((n,h)=>n+done(h),0);
    $('villageProgress').textContent=total+' / '+trades.length*3+' 問・'+trades.length+'職種';
    $('villageHeadingText').textContent='村人名簿　'+totalResidents+'人';
    $('visitHint').textContent=busy?'魚の動きが止まると案内を使えます。':
      '「案内」で家の庭や仕事場へ。英会話をオンにすると、家族や子どもとも話せます。';
    const distance=h=>Math.hypot(g.p.x-h.x,g.p.z-h.z);
    const nearby=h=>near===h||(!h.local&&near?.homeIndex===h.i);
    const list=this.houses.concat(locals).sort((a,b)=>Number(nearby(b))-Number(nearby(a))||distance(a)-distance(b));
    $('villagerList').replaceChildren(...list.map(h=>{
      const here=nearby(h);
      const row=button('',()=>{
        if(here){this.prepareVisit(near);this.panel(false,true);$('changeCourse').focus({preventScroll:true});return}
        this.el.close();g.visitHost(h);
      },here?'near':'');
      row.disabled=busy&&!here;
      row.style.setProperty('--hue','#'+h.color.toString(16).padStart(6,'0'));
      const add=(tag,str)=>{
        const el=document.createElement(tag);el.textContent=str;row.append(el);return el;
      };
      add('i',tradeIcons[h.trade]).setAttribute('aria-hidden','true');
      add('strong',hostName(h));add('small',h.work);
      add('small',h.name+' ・ '+(here?'すぐそば':Math.round(distance(h))+' m'));
      if(h.family?.length){
        const [partner,...kids]=h.family;
        const line=add('span','');line.className='household';
        for(const [role,names] of [['配偶者',partner.who],['子ども',kids.map(k=>k.who).join('・')]]){
          const tag=document.createElement('span');tag.textContent=role+'　'+names;line.append(tag);
        }
      }
      const action=add('b',done(h)+' / 3 問');
      const text=document.createElement('span');text.textContent=here?(near.role?near.who+'と話す':'話す'):'案内 ›';action.append(text);
      return row;
    }));
  }
  renderCourses(){
    const b=this.book;
    const resume=$('resumeCourse');
    resume.hidden=!b.started;
    if(b.started){
      const level=lessons[b.level];
      resume.textContent='つづきから　'+level.name+' ・ '+level.scenes[b.scene].title+'　›';
    }
    const buttons=$('courses').querySelectorAll('button');
    courses.forEach((course,i)=>{
      const el=buttons[i],{solved,total}=b.progress(course);
      const [first,...rest]=course.levels;
      el.querySelector('strong').textContent=course.name;
      el.querySelector('small').textContent=course.hint;
      el.querySelector('b').textContent=rest.length?'英検'+lessons[first].name+'〜'+lessons[rest.at(-1)].name:'はじめて';
      el.querySelector('span').textContent=solved+' / '+total+'問';
      el.querySelector('progress').max=total;
      el.querySelector('progress').value=solved;
      el.onclick=()=>this.startLevel(b.recent[i]);
    });
    (b.started?resume:buttons[0]).focus({preventScroll:true});
  }
  startLevel(id){
    this.book.selectLevel(id);
    this.choosing=false;this.panel(false,true);
    $('changeCourse').focus({preventScroll:true});
  }
  count(){
    $('feathers').textContent='ことばの羽　'+this.book.solved.size+' / '+itemIds.size;
    $('saveNote').hidden=!this.book.unsaved;
  }
  perks(){
    const b=this.book,box=$('abilityList');
    box.replaceChildren();
    for(const [key,min,title,note] of abilities){
      const locked=b.solved.size<min;
      const a=button('',()=>{b.toggle(key);this.perks();this.count()});
      const name=document.createElement('strong'),desc=document.createElement('small'),status=document.createElement('b');
      name.textContent=title+'　'+min+'枚';desc.textContent=note;
      status.textContent=locked?'あと'+(min-b.solved.size)+'枚':b.enabled[key]?'ON':'OFF';
      a.disabled=locked;a.setAttribute('aria-pressed',String(b.enabled[key]));
      a.append(name,desc,status);box.append(a);
    }
    const places=this.houses.filter(h=>b.visited.has(h.i));
    $('travelBox').hidden=!b.enabled.travel;
    $('windTrip').disabled=!places.length||!!this.game.dip;
    options('destinations',places.length?places.map(h=>h.name+' ・ '+hostName(h)):['最初に家の中へ入ってみよう'],0,()=>{});
    $('windTrip').onclick=()=>{
      const h=places[$('destinations').selectedIndex];
      if(h&&b.enabled.travel&&b.visited.has(h.i)){this.el.close();this.game.travel(h)}
    };
  }
  question(){
    this.silence();
    const b=this.book,level=lessons[b.level],host=this.host,scene=host?this.work:level.scenes[b.scene];
    const index=host?this.step:b.index,item=this.current=scene.items[index];
    const course=courseOf(b.level),starter=!!host||course.levels.length===1;
    const change=(field,i)=>{b[field]=i;if(field!=='mode')b.index=0;b.save();this.question()};
    $('courseName').textContent=host?hostName(host):course.name;
    $('changeCourse').textContent=host?'通常の練習へ':'レベル変更';
    $('workTitle').hidden=!host;
    $('level').parentElement.hidden=!!host;
    if(host){
      $('workTitle').firstElementChild.textContent=scene.title;
      $('workTitle').lastElementChild.textContent=host.name;
    }
    $('level').hidden=starter;
    options('level',course.levels.map(n=>'英検'+lessons[n].name),course.levels.indexOf(b.level),i=>{
      if(this.solved)this.advance();
      this.startLevel(course.levels[i]);
    });
    options('situation',level.scenes.map(s=>s.title+'　'+s.items.filter(t=>b.solved.has(t.id)).length+'/3'),b.scene,i=>change('scene',i));
    $('practice').replaceChildren(...modes.map((title,i)=>{
      const el=button(title,()=>change('mode',i));el.setAttribute('aria-pressed',String(i===b.mode));return el;
    }));
    this.solved=false;
    $('voiceNote').textContent='';
    this.speaker=host||this.game.nearHost();
    $('askVoice').options[0].textContent=this.autoLabel();
    $('speaker').textContent=(this.speaker?.who||'村人')+'　・　'+(index+1)+' / 3';
    $('questionText').textContent=item.question;$('questionText').hidden=b.mode===1;
    $('jpText').textContent=item.meaning;$('jpText').hidden=!starter||b.mode===1;
    $('meaning').textContent=$('jpText').hidden?'日本語ヒント':'ヒントを隠す';
    const tasks=starter?['ミャウルの へんじを えらぼう','よく きいて へんじを えらぼう','ことばを ならべよう']:
      ['ミャウルの返事を選ぼう','聞こえた言葉への返事を選ぼう','この意味になるように並べよう'];
    $('taskLabel').textContent=tasks[b.mode];
    $('feedback').textContent='';$('afterReply').hidden=true;$('assembly').hidden=b.mode!==2;
    $('replies').hidden=b.mode===2;
    if(b.mode===2)this.build();
    else{
      const order=shuffled(scene.items);
      $('replies').replaceChildren(...order.map((option,i)=>{
        const choice=button(option.reply,()=>{
          if(this.solved)return;
          if(option===item)this.correct();
          else{
            if(this.voices.auto)this.say(option.reply,1,'replyVoice');
            choice.disabled=true;
            $('feedback').textContent='「'+option.translation+'」'+(starter?'ほかの へんじも ためそう！':'とは別の返事を選んでみよう。');
          }
        });
        choice.lang='en';choice.dataset.num=i+1;
        return choice;
      }));
    }
    $('lessonBody').scrollTop=0;
    if(this.voices.auto)this.say(item.question);
  }
  build(){
    const item=this.current,words=shuffled(chunks(item.reply),true),selected=[];
    $('targetMeaning').textContent=item.translation;
    const render=()=>{
      $('picked').replaceChildren(...selected.map((id,i)=>button(words[id],()=>{selected.splice(i,1);render()})));
      $('wordBank').replaceChildren(...words.map((w,i)=>{
        const el=button(w,()=>{selected.push(i);render()});
        el.disabled=selected.includes(i);return el;
      }));
      $('checkWords').disabled=selected.length<words.length;
      $('feedback').textContent='';
    };
    $('resetWords').onclick=()=>{selected.length=0;render()};
    $('checkWords').onclick=()=>{
      if(selected.map(i=>words[i]).join(' ')===item.reply)this.correct();
      else $('feedback').textContent='もう一度、語順を考えてみよう。選んだ語はタップで戻せます。';
    };
    render();
  }
  advance(){
    this.solved=false;
    if(this.host)return ++this.step<this.work.items.length;
    return this.book.advance();
  }
  correct(){
    if(this.solved)return;
    this.solved=true;
    const item=this.current,b=this.book;
    const fresh=b.solve(item),ability=fresh&&abilities.find(([,n])=>b.solved.size===n);
    this.silence();
    $('questionText').hidden=false;$('jpText').hidden=false;$('meaning').textContent='ヒントを隠す';
    $('replies').hidden=$('assembly').hidden=true;
    $('taskLabel').textContent='ミャウル';
    $('feedback').textContent=fresh?'正解！　ことばの羽 ＋1'+(ability?'　「'+ability[2]+'」解放！':''):'正解！　復習できたね';
    $('answerText').textContent=item.reply;$('answerJP').textContent=item.translation;
    $('afterReply').hidden=false;
    this.count();
    if(this.host){
      const last=this.step===this.work.items.length-1;
      $('nextLine').textContent=last?this.host.who+'とお別れする　›':'次の会話へ　›';
      $('nextLine').onclick=()=>{if(this.advance())this.question();else this.el.close()};
    }else{
      const scene=lessons[b.level].scenes[b.scene];
      $('situation').selectedOptions[0].textContent=scene.title+'　'+scene.items.filter(q=>b.solved.has(q.id)).length+'/3';
      const end=b.index===2,last=end&&b.scene===lessons[b.level].scenes.length-1;
      $('nextLine').textContent=last?(courseOf(b.level).levels.at(-1)===b.level?'レベルを選ぶ　›':'次の級へ　›'):end?'次の場面へ　›':'次の会話へ　›';
      $('nextLine').onclick=()=>{if(this.advance())this.question();else this.chooseCourse()};
    }
    if(this.voices.auto)this.say(item.reply,1,'replyVoice');
    $('nextLine').focus({preventScroll:true});
    $('nextLine').scrollIntoView({block:'nearest'});
  }
}
