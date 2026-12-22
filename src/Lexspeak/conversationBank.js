// One short exchange per lesson. A's opening is lesson.cue. In B's reply,
// [model/contrast/contrast] drives the contextual gap and error-spotting task.
// Final column is the listening inference, not a transcript to display in advance.
const lines = `
It is [a/an/are] bag.|What is inside?|A pen and a book.|ব্যাগে লেখার ও পড়ার জিনিস আছে
I say good [morning/mornings/morning's].|And at night?|I say good night.|দিনের সময় অনুযায়ী সম্ভাষণ বদলায়
Please [sit/sits/sitting] here.|By the door?|Yes, thank you for waiting.|দরজার কাছে বসতে বলা হচ্ছে
My name is Lina. I [am/is/are] a nurse.|Where do you work?|At the city clinic.|লিনা ক্লিনিকে কাজ করেন
This [is/are/am] my brother.|Is he a student?|Yes, he studies art.|ভাই শিল্পকলা পড়ে
I [live/lives/living] in Sylhet.|Are you at home now?|No, I am at work.|বক্তা এখন কর্মস্থলে
I [feel/feels/feeling] tired.|Do you need a break?|Yes, five minutes, please.|পাঁচ মিনিট বিশ্রাম দরকার
He [is/are/am] my uncle. She is my aunt.|Are they visiting?|Yes, for a week.|আত্মীয়েরা এক সপ্তাহ থাকবেন
We [are/is/am] at the gate.|Where are the others?|They are inside.|দলের কিছু সদস্য ভেতরে
No, she [isn't/aren't/am not] ready.|Can we wait?|Yes, she needs a minute.|বন্ধুর আর এক মিনিট দরকার
I [have/has/having] a box.|Is it a gift?|Yes, it is for my sister.|উপহারটি বোনের জন্য
These [are/is/am] my shoes.|And those boots?|Those are my father's.|বুটজোড়া বাবার
Is that [your/yours/you] phone?|No, mine is black.|Then the blue one is Sam's.|নীল ফোনটি স্যামের
I can [see/sees/seeing] the number eight.|How many pens are there?|There are three.|সংখ্যাটি আট হলেও কলম তিনটি
It [is/are/am] nine o'clock. We start at ten.|How long can we wait?|One hour.|শুরু হতে এক ঘণ্টা বাকি
My class is [in/at/on] June.|Is it online?|No, we meet at school.|জুনের ক্লাস স্কুলে হবে
Let's meet [on/in/at] Friday.|Morning or evening?|Morning works best.|শুক্রবার সকালে দেখা করা সুবিধাজনক
There [are/is/am] two desks.|Is there a chair?|Yes, next to the door.|ঘরে দুটি ডেস্ক ও দরজার পাশে চেয়ার
There [is/am/are] a park nearby.|Where is the entrance?|Opposite the bank.|পার্কের প্রবেশপথ ব্যাংকের উল্টো দিকে
The keys [are/is/am] in the drawer.|Which drawer?|The top one.|চাবি ওপরের ড্রয়ারে
I [like/likes/liking] the green one.|Is it yours?|No, mine is blue.|পছন্দ সবুজ হলেও নিজেরটি নীল
My teacher [is/are/am] very kind.|How does she help?|She explains new words.|শিক্ষক নতুন শব্দ বুঝিয়ে দেন
I [do/does/am] not like fish.|Would you like rice and eggs?|Yes, please.|মাছের বদলে ভাত ও ডিম পছন্দ
Can I [have/has/having] some tea?|With sugar?|No sugar, please.|চিনি ছাড়া চা চাওয়া হয়েছে
We need some rice. How [much/many/few] rice is left?|Just one cup.|Then let's buy a kilo.|চাল কম থাকায় আরও কেনা হবে
Do you [have/has/having] this shirt in white?|Yes, what size?|Medium, please.|মাঝারি মাপের সাদা জামা দরকার
I travel [by/on/at] bus.|Do you walk too?|Yes, from the bus stop.|বাস থেকে নেমে হাঁটতে হয়
Turn [left/lefts/lefting] at the bridge.|Before the market?|Yes, the market is further on.|বাজারের আগেই বাঁয়ে মোড়
My cousins [are/is/am] here.|Do they have tickets?|Yes, please show them the seats.|টিকিট আছে, আসন দেখাতে হবে
I'm Jo. I [work/works/working] at a bank and live with my sister.|What does she do?|She runs a small shop.|একজন ব্যাংকে, অন্যজন দোকানে কাজ করেন

I [check/checks/checking] the mail before breakfast.|What comes next?|I make tea and read the paper.|নাশতার আগে ডাক দেখা হয়
She [answers/answer/answering] calls at reception.|Does she take messages?|Yes, she writes them in a notebook.|রিনা ফোনের বার্তা লিখে রাখেন
We usually [meet/meets/meeting] after lunch.|What do you discuss?|We plan the next day's work.|দুপুরের পর পরদিনের পরিকল্পনা হয়
I [don't/doesn't/am not] drink coffee after six.|Why not?|It keeps me awake.|ঘুমের জন্য সন্ধ্যায় কফি বাদ
She [doesn't/don't/isn't] work on Sundays.|Who covers her shift?|I do, and she covers mine on Tuesday.|রবিবারের বদলে মঙ্গলবার পালা বদল হয়
[Do/Does/Are] you travel to work by train?|Only on weekdays. Why?|I'd like to share a ride on Saturday.|শনিবার একসঙ্গে যাত্রার প্রস্তাব
When does he [start/starts/starting] work?|At eight. Do you need him earlier?|No, I'll call after eight.|কাজ শুরুর পর ফোন করা হবে
Where [do/does/are] you change buses?|At the library. Why do you ask?|I'm taking the same route tomorrow.|কাল একই পথে যাওয়ার জন্য খোঁজ নেওয়া হচ্ছে
I work from home [twice/two/twos] a week.|Which days?|Monday and Wednesday, unless we have visitors.|সাধারণত সোম ও বুধবার বাড়ি থেকে কাজ
First, I [list/lists/listing] my tasks. Then I set priorities.|What do you do last?|Finally, I set aside time for calls.|সবশেষে ফোনের সময় রাখা হয়
I can [cook/cooks/to cook] dinner on my own.|Can you shop as well?|I can't today, but I can tomorrow.|আজ রান্না সম্ভব, কেনাকাটা কাল
Can we [fill/fills/to fill] it in together?|Which part is difficult?|I need help with the address section.|ঠিকানার অংশে সাহায্য দরকার
Please sign in now. Don't [enter/enters/entering] yet.|Should we wait here?|Yes, until someone calls your name.|নাম ডাকা পর্যন্ত বাইরে অপেক্ষা
I'm [feeling/feel/feels] better today.|Do you still have a cough?|A little, but the fever is gone.|জ্বর সেরেছে, কাশি কিছুটা আছে
I'm staying home [because/because of/despite] the roads are flooded.|Will you miss the class?|No, I can join by phone.|রাস্তা ডুবলেও ফোনে ক্লাস করা যাবে
I can [hear/hears/to hear] you now.|Can I speak to your manager?|Please hold while I transfer you.|কলটি ম্যানেজারের কাছে দেওয়া হচ্ছে
Sorry, I didn't [catch/caught/catching] the last word.|It was Hill. Shall I spell it?|Yes, please say each letter slowly.|শেষ শব্দের বানান ধীরে বলতে হবে
What [is/are/am] your booking number?|It ends in forty. Is that enough?|Please confirm the full number.|বুকিং নম্বরের শেষ অংশ যথেষ্ট নয়
I [don't/doesn't/haven't] have my key with me.|Do you have the spare?|Yes, it's in my pocket.|বিকল্প চাবি সঙ্গে আছে
She [has/have/having] a ticket but no map.|Does she have the address?|Yes, I wrote it on her ticket.|ঠিকানা টিকিটে লেখা আছে
I need [to buy/buy/to buying] a book. I'd like to read it tonight.|Which one?|The one about local history.|স্থানীয় ইতিহাসের বই কিনতে হবে
He [needs/need/needing] to email the office.|Do we need to wait?|No, he can send it from home.|বাড়ি থেকে ইমেইল পাঠানো সম্ভব
I'd [like/likes/liking] to order some soup.|Would you like some bread with it?|Yes, two slices, please.|সুপের সঙ্গে দুই টুকরো রুটি
I enjoy [reading/read/to read] on the train.|What do you read?|Short stories, because the trip is quick.|ছোট যাত্রায় ছোটগল্প পড়া হয়
This is [for/at/of] my mother.|Shall I wrap it?|Yes, and please give me a card.|মায়ের উপহার মুড়িয়ে কার্ড দিতে বলা হয়েছে
I usually [arrive/arrives/arriving] ten minutes early.|Where do you wait?|Near the main gate so you can see me.|আগে পৌঁছে মূল ফটকে অপেক্ষা
May I [have/has/to have] your name, please?|I'm Sara. Where is the office?|It's next to the pharmacy on your right.|অফিসটি ডান দিকে ফার্মেসির পাশে
Please [bring/brings/bringing] your receipt and keep the original safe.|Can I bring a copy?|Yes, but don't forget your ID.|রসিদের কপি চলবে, পরিচয়পত্র দরকার
Let's [work/works/to work] in pairs.|Which part should I do?|Let me make the list while you check the prices.|একজন তালিকা করবে, অন্যজন দাম যাচাই করবে
I'm Mina. I'm here [to discuss/to discussing/discuss] the project.|When are you free?|Can we meet at noon in the library?|প্রকল্পের বৈঠক দুপুরে লাইব্রেরিতে করার প্রস্তাব

I [was/were/am] at the station yesterday.|Were you alone?|No, we were there to meet my aunt.|খালাকে নিতে স্টেশনে যাওয়া হয়েছিল
Yesterday I [visited/visit/visiting] the new office.|Did you stay long?|I left after lunch to catch a train.|ট্রেন ধরতে দুপুরের পর অফিস ছাড়া হয়
Last week I [took/take/taked] a boat to an island.|What happened later?|Later, I rented a bike and explored the coast.|নৌকার পর সাইকেলে উপকূল ঘোরা হয়
When did you [leave/left/leaving] the clinic yesterday?|Just before five. Why?|I arrived at five and missed you.|অল্প সময়ের ব্যবধানে দেখা হয়নি
I didn't [finish/finished/finishing] the report.|What held you up?|We didn't receive the figures until this morning.|তথ্য দেরিতে আসায় প্রতিবেদন অসম্পূর্ণ
The meeting took place [on/at/in] Monday afternoon.|Was that before the call?|No, the call came on Sunday night.|ফোন এসেছিল বৈঠকের আগের রাতে
I [am/is/are] checking the figures right now.|Can I see them?|We're fixing one error now. I'll send them shortly.|একটি ভুল ঠিক করে হিসাব পাঠানো হবে
I'm busy [preparing/prepare/to preparing] for a meeting.|When can I call back?|I'm still waiting for the agenda. Try again at four.|চারটায় আবার ফোন করতে বলা হয়েছে
I was [driving/drive/drove] when you called.|Did you hear the phone?|Yes, but I waited until I could stop safely.|গাড়ি থামানোর পর সাড়া দেওয়া হয়েছে
I'll [send/sent/to send] the draft now.|What about the final copy?|We will review it together tomorrow.|চূড়ান্ত কপি কাল একসঙ্গে দেখা হবে
We're planning [to open/opening/to opening] a second shop.|Have you chosen a location?|We're going to visit two sites next week.|দ্বিতীয় দোকানের জন্য দুটি জায়গা দেখা হবে
We [are/is/am] meeting on Thursday at three.|Has the room changed?|Yes, the meeting is now scheduled for the main hall.|বৃহস্পতিবারের বৈঠক মূল হলে সরেছে
I'll [be/am/to be] at the airport at noon.|Will you be near the exit?|Yes, I'll be waiting by the taxi stand.|বিমানবন্দরের ট্যাক্সি স্ট্যান্ডে অপেক্ষা
I have already [sent/send/sending] the invitations.|Has anyone replied?|We've just heard from two teachers.|দুজন শিক্ষক সাড়া দিয়েছেন
Have you ever [spoken/spoke/speak] to a large audience?|Once, with a colleague. What about you?|I've never done it alone either.|কেউই একা বড় শ্রোতাদলের সামনে বলেননি
I've [started/start/starting] the research, but I haven't written the introduction yet.|Have you found any sources?|Yes, two recent surveys look promising.|গবেষণা শুরু হলেও ভূমিকা লেখা বাকি
I've worked here [since/for/during] March.|How long have you been waiting for a promotion?|For six months, although the post only opened last week.|মার্চ থেকে কাজ আর ছয় মাস ধরে পদোন্নতির অপেক্ষা
We [had/have/are] already locked the doors before you arrived.|How did I get in, then?|The caretaker let you in through the side entrance.|মূল দরজা বন্ধ থাকায় পাশের পথ ব্যবহার
By Friday I'll have [completed/complete/completing] the first draft.|Will the team have time to check it?|Yes, we hope to finish the review by Monday.|শুক্রবার খসড়া ও সোমবারের মধ্যে পর্যালোচনার লক্ষ্য
The form [was/were/has] checked and the original has been sent.|Who has the copy?|It will be reviewed by the accounts team tomorrow.|কপিটি কাল হিসাব বিভাগ দেখবে
We must [check/checks/to check] every entry before we sign.|Do you have to stay late?|Only if we find a difference between the lists.|তালিকায় গরমিল থাকলেই দেরি হবে
You don't [have/has/having] to attend the lunch.|Can I skip the briefing too?|No, you must not miss the briefing.|মধ্যাহ্নভোজ ঐচ্ছিক, ব্রিফিং বাধ্যতামূলক
You should [record/recording/to record] a short answer each day.|What should I do with it?|You could also compare it with a model and repeat one line.|রেকর্ড শুনে নমুনার সঙ্গে তুলনা করার পরামর্শ
We might [move/moved/to move] the event indoors.|May I tell the guests now?|Please wait until we know whether it will rain.|আবহাওয়া নিশ্চিত হলে অতিথিদের জানানো হবে
I should have [called/call/calling] before I left.|Would that have helped?|Yes, we could have avoided a second journey.|আগে ফোন করলে দ্বিতীয় যাত্রা এড়ানো যেত
Would you mind [checking/check/to check] these names for me?|All of them?|Just the last page, since the first two are correct.|শুধু শেষ পাতার নাম যাচাই করতে হবে
Why don't we [split/splitting/to split] the work?|How about starting with the longest section?|Good idea. Shall I read while you take notes?|একজন পড়বেন আর অন্যজন নোট নেবেন
If you [agree/agrees/agreeing], I'll help with the delivery.|Can you collect the boxes first?|I'll collect them if you send me the address.|ঠিকানা পেলে বাক্স সংগ্রহ করা হবে
If I [had/have had/having] more time, I'd learn to swim.|Would you take lessons?|I'd join the evening class if I could leave work earlier.|কাজ আগে শেষ হলে সন্ধ্যার ক্লাসে যোগ দেওয়ার ইচ্ছা
If I'd known about the delay, I would have [taken/took/take] the train.|Would you still have arrived on time?|Probably. We would have missed the traffic outside the city.|বিলম্বের খবর থাকলে ট্রেনে যানজট এড়ানো যেত

We were late [because/because of/despite] the bridge was closed.|Was there another route?|The detour added an hour, so we missed the ferry.|সেতু বন্ধ থাকায় ঘুরে গিয়ে ফেরি ছুটেছে
We won't stop until everyone [has/have/having] spoken.|What if the chair leaves early?|Unless she objects, I'll keep a record of the remaining views.|আপত্তি না থাকলে বাকি মতামত নথিভুক্ত হবে
[Although/Despite/Because of] the weather was bad, we agreed to continue.|Did anyone turn back?|Two walkers did, but the rest continued despite the rain.|বৃষ্টিতে দুজন ফিরলেও বাকিরা চলেছেন
This is the person [who/which/whose] helped us find the station.|Is that the guide you mentioned?|No, that's the driver who stopped to help.|সাহায্যকারী ব্যক্তি চালক
The coastal route is [shorter/shortest/short] than the hill road.|Is it also cheaper?|No, the toll is too high for our budget.|ছোট পথটির টোল বেশি
This is the [most/more/much] reliable of the three options.|Is it as quick as the others?|Almost, and it runs even when the bridge is closed.|সেতু বন্ধ থাকলেও নির্ভরযোগ্য বিকল্পটি চলে
In my opinion, the offer [is/are/be] fair if repairs are included.|Which repair matters most?|I think the roof needs to be fixed before we move in.|বাসায় ওঠার আগে ছাদ মেরামত জরুরি
I agree that the price [looks/look/looking] attractive.|Then why hesitate?|I'm not sure whether the rent includes maintenance.|ভাড়ায় রক্ষণাবেক্ষণ অন্তর্ভুক্ত কি না অনিশ্চিত
I see your point, but I'd rather [wait/waiting/to wait] for a written quote.|What could we do today?|Could we instead agree on a date for the inspection?|দাম চূড়ান্ত করার আগে পরিদর্শনের তারিখ ঠিক করার প্রস্তাব
We should focus [on/at/of] safe drinking water first.|What about new roads?|We need more money for both, but the wells cannot wait.|রাস্তার আগে নিরাপদ পানির অগ্রাধিকার
I'm afraid the line [is/are/being] breaking up.|Should I call back?|Could you send me the reference number by text instead?|নম্বরটি ফোনে না বলে বার্তায় পাঠানোর অনুরোধ
Could we [move/moved/to move] it to Thursday afternoon?|Is two suitable?|I'll get back to you once I've checked the train times.|ট্রেনের সময় দেখে বৈঠকের সময় জানানো হবে
It all [began/begin/begun] just after the shop opened.|What did you notice first?|At first, I thought the van was making a routine delivery.|শুরুতে ভ্যানটিকে স্বাভাবিক সরবরাহের গাড়ি মনে হয়েছিল
Suddenly, the alarm [went/go/gone] off and everyone stopped.|Did you see the driver?|No. Then I noticed that the van door was open.|অ্যালার্মের পর ভ্যানের দরজা খোলা দেখা যায়
In the end, the guard [found/find/finding] the missing parcel.|Had someone taken it?|No, it turned out that the label had fallen off.|লেবেল খুলে যাওয়ায় পার্সেলটি খুঁজে পাওয়া যাচ্ছিল না
He [said/told/saying] that he had left the parcel at the gate.|Did the guard agree?|She told me that nobody had signed for it.|চালকের বক্তব্য থাকলেও গ্রহণের স্বাক্ষর নেই
She asked me where [I had put/had I put/I had putting] the keys.|Did she ask anything else?|She wanted to know whether the office was locked.|চাবির অবস্থান ও অফিসে তালা দেওয়া নিয়ে প্রশ্ন
According [to/at/of] the driver, the shop was already closed.|Is there independent evidence?|The message says the lights were off, which is a different claim.|আলো বন্ধ থাকাই দোকান বন্ধের প্রমাণ নয়
The problem [is/are/being] that orders keep going to the old address.|What would success look like?|Our goal is to verify the address before each dispatch.|প্রতিবার পাঠানোর আগে ঠিকানা যাচাইয়ের লক্ষ্য
I'd like you [to repair/repairing/to repairing] the leak before Friday.|Would you let the plumber in tomorrow?|I'm willing to stay home if you confirm the time today.|সময় নিশ্চিত হলে বাড়িতে থাকার সম্মতি
I'm [calling/call/called] about the missing parcel.|I'm sorry to hear that it hasn't arrived. May I check the address?|Yes, the receipt shows the wrong street.|রসিদে রাস্তার নাম ভুল
Could you tell me when [you paid/did you pay/you did paid]?|Last Friday. What else would you like to know?|I'd like to know whether the seller sent a confirmation.|মূল্য পরিশোধের পর নিশ্চিতকরণ এসেছিল কি না জানতে চাওয়া হচ্ছে
I'm concerned [about/by/of] the delay in getting a replacement.|It sounds like the timing is critical. Is that right?|Yes, I need the equipment for a course next week.|আগামী সপ্তাহের কোর্সের জন্য সরঞ্জামটি দরকার
Do you mean that the seller [sent/send/sending] a second parcel?|Yes, but it went to the same address.|Did I hear you correctly when you said the address was never changed?|দ্বিতীয় পার্সেলও একই ঠিকানায় গেছে
Could I [see/saw/to see] the original receipt?|I only have a photo. Will that help?|Please attach the photo while you look for the original.|মূল রসিদ খোঁজার সময় ছবি পাঠাতে বলা হয়েছে
One option is [to replace/replaced/to replacing] the lock today.|What if the parts aren't available?|Another possibility is to fit a temporary lock until Monday.|যন্ত্রাংশ না পেলে সাময়িক তালার প্রস্তাব
We can agree if the owner [covers/cover/covering] the installation cost.|Would you cover the materials?|We're prepared to pay for those if we see the estimate first.|হিসাব দেখে উপকরণের খরচ দেওয়ার প্রস্তাব
The next step is [to compare/compared/to comparing] the two estimates.|Can we decide today?|I'll need to check whether both prices include labour first.|দুই দরেই শ্রমমূল্য আছে কি না দেখা হবে
My understanding [is/are/being] that the owner will replace the lock.|What did I ask you to confirm?|You asked me to check who will pay for the installation.|তালা বদল ঠিক হলেও মজুরি কার তা বাকি
To recap, the wrong address [caused/cause/causing] two failed deliveries.|What do you suggest?|I suggest we confirm the new address in writing and arrange collection.|লিখিতভাবে ঠিকানা নিশ্চিত করে সংগ্রহের প্রস্তাব

Today I'd like [to discuss/to discuss about/to discussing] safety outside our school.|Where will you begin?|Let me begin with the crossing that children use every morning.|বক্তৃতা শুরু হবে স্কুলের পাশের রাস্তা পারাপার নিয়ে
First, I'll [cover/covers/to cover] the survey results.|What comes after the figures?|Next, we'll look at two designs and compare their costs.|জরিপের পর দুটি নকশার খরচ তুলনা
Imagine that your child [has/have/having] to cross this road in the dark.|Is that a daily risk?|In winter it is. What if we installed a light at each crossing?|শীতে অন্ধকার কমাতে আলো বসানোর প্রস্তাব
Let's [turn/turning/to turn] to the maintenance plan.|Why raise that now?|A low purchase price may hide high running costs. That brings us to the annual budget.|ক্রয়মূল্যের সঙ্গে চলতি খরচও বিবেচ্য
What [matters/matter/mattering] most is that drivers can see children early.|Would brighter signs be enough?|Not on their own. Remember that visibility also depends on parked cars.|পার্ক করা গাড়িও দৃষ্টিসীমায় প্রভাব ফেলে
Take the crossing near the library, [for/at/by] example.|What happens there at dusk?|A delivery van often blocks the sign just as the evening classes finish.|ক্লাস ছুটির সময় ভ্যান সাইনবোর্ড ঢেকে রাখে
In other [words/word/wording], the cheapest bid may cost more over time.|How would you explain that to parents?|Put simply, we can pay less today and still spend more on repairs.|সস্তা প্রস্তাবে পরে মেরামত খরচ বেশি হতে পারে
Would you like me [to explain/explaining/to explaining] how we measured traffic?|Yes. Did you count weekends?|No, we counted vehicles on school days only, so the figures have limits.|গণনায় শুধু স্কুল খোলা থাকার দিন ছিল
We're here [to decide/to deciding/to decides] where to test the new lights.|What's the first item on the agenda?|The first item is the site survey, and we have ten minutes for it.|প্রথম দশ মিনিট স্থান জরিপের জন্য
Before we continue, let's [review/reviewing/to review] what remains unresolved.|Can we return to the budget?|Yes, provided we leave five minutes to assign responsibilities.|শেষ পাঁচ মিনিট দায়িত্ব ভাগের জন্য থাকবে
I'm writing [regarding/regarding to/regard] the revised project schedule.|What should the recipient do?|Please confirm the delivery date before we notify the school.|স্কুলকে জানানোর আগে তারিখ নিশ্চিত করতে হবে
Please find the updated budget [attached/attaching/attach].|Does it include installation?|Yes, and I'd appreciate confirmation that both pages arrived.|দুই পাতা পৌঁছেছে কি না নিশ্চিত করতে বলা হয়েছে
I'm following [up/out/throughout] on the request I sent last week.|When do you need a decision?|Please let me know by Thursday so I can reserve the equipment.|সরঞ্জাম বুক করতে বৃহস্পতিবারের মধ্যে উত্তর দরকার
I propose that we [split/splitting/to split] the delivery cost equally.|Could we discuss the deadline as well?|Certainly. A later deadline might reduce the total cost for both sides.|সময় বাড়ালে উভয়ের খরচ কমতে পারে
We're flexible [about/between/during] the payment date, but the deposit is fixed.|Could you explain why?|We order materials in advance, so we need a firm commitment.|আগাম উপকরণ কেনায় জমার পরিমাণ নির্দিষ্ট
In return, we could [collect/collected/to collect] the goods ourselves.|What would you expect from us?|We'd ask you to waive the delivery fee and confirm when the goods are ready.|নিজেরা নিলে পরিবহন খরচ বাদ দেওয়ার অনুরোধ
I understand that the deadline [is/are/being] close, but the estimate is incomplete.|Which figure is missing?|Even a small change in the labour rate could affect our final offer.|শ্রমের দর চূড়ান্ত প্রস্তাব বদলাতে পারে
We've [agreed/agree/agreeing] on the final price and the collection date.|Is anything still open?|Both sides agreed to meet again because the warranty period remains unresolved.|দাম ও তারিখ ঠিক হলেও ওয়ারেন্টির মেয়াদ বাকি
My position is that we [need/needs/needing] more time to examine the original.|Does that mean you reject the copy?|No. The problem is that the signature is partly obscured.|স্বাক্ষর অস্পষ্ট হওয়ায় মূল কপি দেখতে সময় দরকার
I [observed/observes/observing] that the gate was open when I arrived.|Can you say who opened it?|No. That would be an inference, not something I personally witnessed.|ফটক খোলা দেখা গেলেও কে খুলেছেন অজানা
I [appear/appears/appearing] for the buyer in this fictional dispute.|Does anyone appear for the seller?|My colleague represents the seller and will address the timing of payment.|সহকর্মী বিক্রেতার হয়ে পরিশোধের সময় নিয়ে বলবেন
The matter [is/are/being] listed for Monday morning.|Has a specific time been confirmed?|The notice says ten, but I'll check whether a revised list has been issued.|নোটিশে দশটা, তবে নতুন তালিকা যাচাই করা হবে
With your permission, I'll [begin/began/to begin] with the agreed facts.|Why start there?|It will let us identify the single issue that still divides the parties.|সম্মত তথ্য থেকে মূল বিরোধ আলাদা করা হবে
We request an adjournment [because/despite/because of] one page is missing.|How much time are you seeking?|One day should be enough to obtain a complete copy and share it with both sides.|অসম্পূর্ণ নথির জন্য এক দিন চাওয়া হচ্ছে
I respectfully [submit/submits/submitting] that the price was paid in full.|What is the basis for that submission?|The seller signed a receipt that records the amount and the date of payment.|বিক্রেতার স্বাক্ষরিত রসিদে তারিখ ও অঙ্ক আছে
The question is [whether/what did/does] the package reached the buyer by Friday.|Is dispatch also disputed?|No. Both parties accept that the seller sent it on Thursday.|বৃহস্পতিবার পাঠানো নিয়ে বিরোধ নেই
Please [turn/turns/to turn] to page two of the bundle.|Which entry should I look at?|You'll find the reference immediately below the signature in the final paragraph.|শেষ অনুচ্ছেদে স্বাক্ষরের নিচে তথ্য আছে
The delivery log [confirms/confirm/confirming] the date of arrival.|Does it identify the recipient?|No, so I rely on the separate signed receipt for that part of my account.|গ্রহীতা শনাক্ত করতে আলাদা রসিদ দরকার
It [follows/follow/following] that we need a clearer copy before drawing a conclusion.|Would a short break resolve that?|Yes. The original is nearby and both parties could inspect it together.|বিরতিতে উভয় পক্ষ মূল নথি দেখতে পারে
We ask the court [to order/ordering/to ordering] a refund under the agreed terms.|Is there an alternative request?|Alternatively, we ask for time to establish the amount still outstanding.|বিকল্প হিসেবে বকেয়া অঙ্ক নির্ধারণের সময় চাওয়া হচ্ছে

Are you asking [whether/do/what did] the receipt is genuine or whether it proves payment?|I'm asking about its date.|In that case, I can confirm the day, but the time is not recorded.|প্রশ্নটি তারিখ নিয়ে এবং সময় নথিভুক্ত নেই
Yes, and the bank record [confirms/confirm/confirming] that the transfer cleared before noon.|Does the receipt show the same time?|No, the receipt gives only the date, so my answer depends on the bank record.|দুপুরের আগের সময়টি ব্যাংকের নথি থেকে পাওয়া
I don't [know/knew/knowing] the exact amount after the discount.|Can you give us an estimate?|I would prefer to check the original invoice rather than risk giving an inaccurate figure.|অনুমান এড়িয়ে মূল বিল যাচাই করা হবে
I accept that the photograph [is/are/being] unclear, but the date is independently recorded.|Does that resolve the dispute?|It settles the date alone. The identity of the person in the photograph remains uncertain.|তারিখ নিশ্চিত হলেও ব্যক্তির পরিচয় অনিশ্চিত
With respect, I [question/questions/questioning] the meaning you give to the final sentence.|What is your reading?|My reading is that the exception applies only where both parties agree in writing.|ব্যতিক্রমটির জন্য লিখিত সম্মতি দরকার বলে বক্তার মত
Returning [to/with/about] the delivery record, I have one further point.|Can you state it briefly?|The entry was made two days later, which limits what it can tell us about the original time.|দুই দিন পরে লেখা তথ্যের সীমাবদ্ধতা আছে
The other side [argues/argue/arguing] that dispatch was sufficient.|What do they rely on?|They rely on a tracking entry that shows when the parcel left the warehouse.|ট্র্যাকিংয়ে গুদাম ছাড়ার সময় দেখা যায়
That [overlooks/overlook/overlooking] the fact that the address changed before dispatch.|Was the seller informed?|Yes. The seller acknowledged the new address in writing the previous afternoon.|পাঠানোর আগেই বিক্রেতা নতুন ঠিকানা স্বীকার করেন
They [differ/differs/differing] in weight, although both boxes carry the same label.|Why does that matter?|The difference suggests we should check the contents before assuming the parcels are identical.|একই লেবেল হলেও ওজনের কারণে ভেতরটা দেখা দরকার
There [is/are/being] no proof that the buyer received the notice personally.|But the envelope was signed for, wasn't it?|Yes, but the signature is unreadable and the record does not identify the person who signed.|অস্পষ্ট স্বাক্ষর দিয়ে গ্রহীতাকে চেনা যাচ্ছে না
It's possible that the camera [was/were/has] switched off during the delivery.|What would help you decide?|We would need the maintenance log to distinguish a power cut from a deliberate shutdown.|বিদ্যুৎ বিভ্রাট আর ইচ্ছাকৃত বন্ধ আলাদা করতে লগ দরকার
In reply, I [submit/submits/submitting] that the receipt records payment alone.|What follows from that distinction?|That is why we seek the delivery record before reaching a conclusion about the date of arrival.|পরিশোধ ও পৌঁছানোর তারিখের প্রমাণ আলাদা
Please [describe/describe about/to describe] the vehicle you saw outside the gate.|It was a small van with a damaged door.|What can you tell us about the position of that door when you first saw it?|প্রথম দেখার সময় দরজার অবস্থা জানতে চাওয়া হচ্ছে
What happened before the alarm [rang/ring/rung]?|A crowd gathered outside the shop.|What did you do after the crowd began to move away?|অ্যালার্মের আগেই ভিড় হয়েছিল
I [heard/hears/hearing] a crash just after eight, but the wall blocked my view.|Could you see the road from there?|Only a small part of it, so I cannot say what caused the noise.|দেয়ালের কারণে শব্দের উৎস দেখা যায়নি
Are you [certain/certainly/certainty] that the clock showed eight when the gate opened?|I remember the hour, not the minutes.|Could you be mistaken about whether it was before or after the call?|সঠিক মিনিট আর ঘটনার ক্রম নিয়ে সংশয়
Earlier, you [said/says/saying] that the camera was off. How do you explain this image?|I was referring to a different camera.|Did you check the number on either device yourself?|দুটি ক্যামেরা আলাদা কি না যাচাইয়ের প্রশ্ন
As far as I [remember/remembers/remembering], the meeting ended before sunset.|Did anyone stay behind?|I cannot say for sure whether anyone remained because I left through a different exit.|অন্য পথে বের হওয়ায় কে রয়ে গিয়েছিলেন জানা নেই
If you [ask/asks/asking] me, reliable transport matters more than a new waiting room.|Can you give an example?|A good example is the last bus, which often leaves before the evening class ends.|শেষ বাস ক্লাস শেষ হওয়ার আগেই চলে যায়
Let me [stress/stressing/to stress] the importance of access for everyone.|What would that mean in practice?|Above all, we need an entrance that people can use without asking for assistance.|সহায়তা ছাড়া ব্যবহারযোগ্য প্রবেশপথের অগ্রাধিকার
Our findings [show/shows/showing] that most delays occur after dispatch.|What do you recommend?|We recommend that you test a new tracking system. We'll send you the full report tomorrow.|বিলম্ব কমাতে নতুন ট্র্যাকিং ব্যবস্থা পরীক্ষার প্রস্তাব
I [find/finds/finding] that the buyer returned the item within three days.|Do you also accept that it was damaged on arrival?|I am not satisfied that the photograph establishes when the damage occurred.|ফেরতের সময় প্রমাণিত হলেও ক্ষতির সময় অনিশ্চিত
In light [of/to/for] the missing page, I disagree with the proposed calculation.|What should the parties do?|I therefore direct the parties to compare the original figures and submit a joint schedule.|মূল অঙ্ক মিলিয়ে যৌথ তালিকা জমা দেওয়ার নির্দেশ
The court [found/finded/finding] that the item had been returned within the agreed period.|What does that mean in practical terms?|In this exercise, we need to confirm the refund amount and agree on a payment date.|ফেরতের অঙ্ক ও পরিশোধের তারিখ ঠিক করা বাকি
It [is/are/being] common ground that the buyer paid the full price before dispatch.|Where do the accounts differ?|The parties disagree about when the package arrived and whether the delay was accepted.|পণ্য পৌঁছানোর সময় ও দেরি মেনে নেওয়া নিয়ে বিরোধ
The issue for determination [is/are/being] whether delivery occurred by the agreed deadline.|Which document will resolve that issue?|This depends on whether the signed record identifies both the parcel and the recipient.|নথিতে পণ্য ও গ্রহীতা দুটোই চেনা জরুরি
Under the agreed terms, we must [distinguish/distinguishes/to distinguish] dispatch from delivery.|Why is that distinction important?|The purpose of this rule is to protect the agreed arrival date, even if the seller posts the goods early.|সময়ের শর্তটি পণ্য পৌঁছানোর সঙ্গে সম্পর্কিত
In this case, the signed record [shows/show/showing] that the parcel arrived on Monday.|How does that support your position?|On that basis, I submit that the Friday deadline was missed despite the earlier dispatch.|আগে পাঠানো হলেও শুক্রবারের সময়সীমা পূরণ হয়নি
Even if the seller [acted/act/acting] promptly, my point stands.|What is the decisive point?|The decisive point is that the agreement measures delivery by arrival, not by the date of posting.|চুক্তিতে পাঠানোর বদলে পৌঁছানোর তারিখ বিবেচ্য
The evidence [establishes/establish/establishing] that the buyer paid in full and received the goods late.|The seller dispatched on Thursday. Why should that matter?|In response, I would point out that arrival was due on Friday. For these reasons, I respectfully ask the court to order a refund.|নির্ধারিত সময়ের পরে পণ্য পাওয়ায় মূল্য ফেরতের আবেদন
`
  .trim()
  .split(/\n+/);

export const conversations = lines.map((line) => {
  const [template, follow, close, gist] = line.split('|');
  const [, choices] = template.match(/\[([^\]]+)\]/);
  const [right, ...wrong] = choices.split('/');
  const render = (word) => template.replace(/\[[^\]]+\]/, word);
  return {
    reply: render(right),
    gap: render('____'),
    right,
    wrong,
    errors: wrong.map(render),
    follow,
    close,
    gist,
  };
});

// Conversation partners stay in the same setting for six lessons. The learner
// tackles a longer part of the exchange and hears a different daily warm-up.
// Start with lesson.partner and lesson.model; add the following pairs in order.
const extensions = [
  'Is this your first visit?|Yes, it is.',
  'Does she live nearby?|Yes, she lives next door.',
  'Are the envelopes in there too?|No, they are on the desk.',
  'Can you describe the phone?|It is small and black.',
  'Can I walk there?|Yes, it takes five minutes.',
  'When can I bring a letter?|Bring it on Monday morning.',
  'Who needs the original?|Keep it here in the blue folder.',
  "Of course. It's Roy, R-O-Y.|Thank you. That's Roy with a Y.",
  'Which shop is still open?|The one beside the station closes at eight.',
  'Do you need the original?|A clear copy is fine for our first meeting.',
  'Did Lina mention the letter?|Yes, she said it was already on its way.',
  "What is taking so long?|I'm still comparing the two addresses.|Will you need help?|Only if they don't match.",
  "What's holding things up?|I haven't received the final invoice yet.|When do you expect it?|It should arrive before noon.",
  'Do we need to sign anything today?|No, we should compare both versions first.|What if the owner is away?|We could arrange a video call instead.',
  "I'm still in a meeting at three.|Would half past four suit you better?|Yes, but I only have ten minutes.|I'll send a short list of questions beforehand.",
  'Was the road still closed at noon?|Yes, so the bus would have taken a long detour.|Was the station easy to reach?|We walked there in ten minutes.',
  "What if the contractor isn't available until next week?|Could we cover the leak temporarily?|Who could arrange that?|The caretaker has offered to come tonight.|Would that work for now?|Yes, provided we agree on a repair date.",
  'Where were you standing?|Across the road, just outside the bank.|Could you read the number plate?|No, a bus blocked part of my view.|Why do you remember the time?|I was checking the time of my appointment.',
  "I paid on Monday. Here is the receipt.|I notice the street name is different. Which address did you give?|I gave the address on the order form.|Do you still have a copy of that form?|Yes, it's in my email.|Let's compare the two before we contact the seller.",
  "Did the owner give an estimate?|Only for the lock itself. Labour wasn't included.|Would you accept a second estimate?|Yes, if it lists parts and labour separately.|Who will contact the installer?|I'll call today and send you both figures in writing.",
  'Why not move the crossing to the corner?|A parked van often blocks the view there.|Would a light solve that problem?|Only partly. We also need to keep the approach clear.|How do you know when the risk is greatest?|Volunteers counted crossings before and after school.|Were weekends included?|No, so our proposal is limited to school days.',
  "The cheaper light uses more electricity. Does that matter?|Yes, please compare the running costs over five years.|Should we include installation as well?|Certainly. Separate the one-off costs from annual costs.|Who will check the estimates?|The project lead will compare them with last year's bills.|When do you need my figures?|By Thursday, so we can circulate them before the meeting.",
  "How much have you paid already?|I paid five hundred as a deposit, leaving five hundred outstanding.|Why should we wait until Friday?|You would save the delivery charge and free up storage space.|What if you miss the collection time?|I can nominate someone to collect on my behalf.|Could you confirm the arrangement today?|Yes. I'll send the amount, date and collection details in writing.",
  "Why can't you rely on the copy?|The bottom line is missing and may show the balance.|Where is the original?|The buyer has it and can bring it this afternoon.|Has the seller seen it?|Not yet. We propose to let both sides inspect it together.|How much time do you need?|We ask for a short break until two, rather than a full day.",
  "Can you identify the signature?|It is next to the seller's printed name.|Is the amount also clear?|Yes. It matches the total on the invoice on page one.|What if this was a different transaction?|Both documents show the same order number.|Does that establish delivery too?|No. I rely on this document only to show payment.|What will you address next?|I will turn to the separate delivery record.",
  'Will the bank record show when the buyer sent the money?|It may show when the bank processed it, which could be later.|How would that affect your position?|It depends on which event the parties treated as payment.|Where is that defined?|The second paragraph refers to receipt of funds.|Is that wording disputed?|No, but we disagree about when the account was credited.|What can you confirm now?|Only that the printed receipt records the correct day.',
  "But there is a signature on the second page.|Yes, beside the driver's name, not the buyer's.|Could the driver have signed on the buyer's behalf?|That is possible, but no authority to do so appears in this record.|Was the parcel subsequently located?|It was found at a collection point two days later.|Does that exclude an earlier attempt to deliver it?|No. An attempted delivery and actual receipt are different events.|Why does that matter here?|The agreed condition refers to receipt by the buyer.|What further evidence would help?|A dated collection receipt would address that question.",
  'Where were you when you heard the noise?|I was inside the shop, near the back door.|Was that door open?|No. I could hear the street, but I could not see it.|What made you mention a van earlier?|A neighbour told me one had stopped at the gate.|Did the neighbour say when?|She said just after eight, but I did not check the time myself.|Can you describe the sound without guessing its cause?|There was a sharp bang followed by the sound of glass falling.|What did you do immediately afterwards?|I stepped outside and called the shopkeeper.',
  "How did you establish the date of return?|The receipt and the shop's own entry show the same date.|Did the seller dispute the damage?|Yes, the seller suggested that it happened after delivery.|What evidence addresses that suggestion?|A photograph taken on arrival shows the same defect described on the return form.|How do you connect the photograph to this item?|The serial number is visible and matches the receipt.|What is the significance of the seven-day period?|It sets the agreed limit for returning a defective item in this exercise.|Was the full price paid?|Yes, and neither party disputes the figure.|How would you explain your decision to the buyer?|You returned the faulty item in time, so the agreed refund applies.",
  "Where is the Friday deadline recorded?|In the second paragraph of the signed order, beside the delivery address.|Does the seller accept that wording?|Yes, but the seller says the buyer agreed to wait.|What supports that suggestion?|A message saying the buyer would be at home on Monday.|Why isn't that an extension?|It confirms availability without saying the deadline has changed.|Did the buyer raise the delay at the time?|Yes. The next message expressly asks why the Friday delivery was missed.|What if the courier was responsible?|The exercise turns on the agreed arrival date, regardless of who transported the goods.|Can you bring the argument together?|The buyer paid in full, the goods arrived late, and no extension was agreed.|What precise outcome follows under these terms?|The agreed remedy is a refund of the price shown on the receipt.",
];
export function longScene(l) {
  return [l.partner, l.model, ...extensions[Math.floor((l.day - 1) / 6)].split('|')];
}
