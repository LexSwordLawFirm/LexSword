// Two additional bilingual examples for each supplemental pattern, in ID order.
// Separators: English | Bengali | English | Bengali. IDs remain unchanged.
const blocks = `
01-1|Reading books helps me relax.|বই পড়লে আমার মন শান্ত হয়।|Walking every morning keeps me active.|প্রতিদিন সকালে হাঁটলে আমি সক্রিয় থাকি।
01-2|Not eating breakfast makes me hungry.|সকালের খাবার না খেলে আমার ক্ষুধা লাগে।|Not practising regularly slows my progress.|নিয়মিত অনুশীলন না করলে আমার উন্নতি ধীর হয়।
01-4|What makes speaking English easy?|কী ইংরেজি বলা সহজ করে?|What makes cooking fun?|কী রান্না করাকে মজার করে?
02-1|I want to read a book.|আমি একটি বই পড়তে চাই।|I want to visit my friend.|আমি আমার বন্ধুর কাছে যেতে চাই।
02-2|I do not want to buy this bag.|আমি এই ব্যাগটি কিনতে চাই না।|I do not want to wait here.|আমি এখানে অপেক্ষা করতে চাই না।
02-3|Do you want to drink tea?|আপনি কি চা পান করতে চান?|Do you want to go home?|আপনি কি বাড়ি যেতে চান?
02-4|What do you want to eat?|আপনি কী খেতে চান?|What do you want to buy?|আপনি কী কিনতে চান?
03-1|Practise reading aloud.|জোরে পড়ার অনুশীলন করুন।|Practise writing short sentences.|ছোট বাক্য লেখার অনুশীলন করুন।
03-2|I do not practise writing on Sundays.|আমি রবিবার লেখার অনুশীলন করি না।|I do not practise driving at night.|আমি রাতে গাড়ি চালানোর অনুশীলন করি না।
03-3|Do you practise speaking at home?|আপনি কি বাড়িতে বলার অনুশীলন করেন?|Do you practise writing every day?|আপনি কি প্রতিদিন লেখার অনুশীলন করেন?
03-4|How often do you practise speaking English?|আপনি কতবার ইংরেজি বলার অনুশীলন করেন?|How often do you practise reading aloud?|আপনি কতবার জোরে পড়ার অনুশীলন করেন?
04-1|There is nothing to fear.|ভয়ের কিছু নেই।|There is nothing to hide.|লুকানোর কিছু নেই।
04-2|There is nothing to read.|পড়ার কিছু নেই।|There is nothing to buy.|কেনার কিছু নেই।
04-3|Is there nothing to eat?|খাওয়ার কিছুই নেই কি?|Is there nothing to read?|পড়ার কিছুই নেই কি?
04-4|Why is there nothing to eat?|খাওয়ার কিছু নেই কেন?|Why is there nothing to read?|পড়ার কিছু নেই কেন?
05-1|It is easy to learn this word.|এই শব্দটি শেখা সহজ।|It is important to drink water.|পানি পান করা গুরুত্বপূর্ণ।
05-2|It is not safe to drive here.|এখানে গাড়ি চালানো নিরাপদ নয়।|It is not hard to read this.|এটি পড়া কঠিন নয়।
05-3|Is it easy to find the station?|স্টেশন খুঁজে পাওয়া কি সহজ?|Is it safe to swim here?|এখানে সাঁতার কাটা কি নিরাপদ?
05-4|Why is it useful to take notes?|নোট নেওয়া কেন উপকারী?|Why is it hard to wake up early?|তাড়াতাড়ি ঘুম থেকে ওঠা কেন কঠিন?
06-1|I am going to the market.|আমি বাজারে যাচ্ছি।|She is going to school.|তিনি স্কুলে যাচ্ছেন।
06-2|I am not going to the bank.|আমি ব্যাংকে যাচ্ছি না।|We are not going to the park.|আমরা পার্কে যাচ্ছি না।
06-3|Are you going to school?|আপনি কি স্কুলে যাচ্ছেন?|Are you going to the office?|আপনি কি অফিসে যাচ্ছেন?
06-4|Which bank are you going to?|আপনি কোন ব্যাংকে যাচ্ছেন?|Which hotel are they going to?|তাঁরা কোন হোটেলে যাচ্ছেন?
07-1|He is coming from school.|তিনি স্কুল থেকে আসছেন।|They are coming from the market.|তাঁরা বাজার থেকে আসছেন।
07-2|He is not coming from home.|তিনি বাড়ি থেকে আসছেন না।|They are not coming from the station.|তাঁরা স্টেশন থেকে আসছেন না।
07-3|Are you coming from work?|আপনি কি কাজ থেকে আসছেন?|Are you coming from the market?|আপনি কি বাজার থেকে আসছেন?
07-4|Where is she coming from?|তিনি কোথা থেকে আসছেন?|Where are they coming from?|তাঁরা কোথা থেকে আসছেন?
08-1|In writing an email, clarity matters.|ইমেইল লেখার ক্ষেত্রে স্পষ্টতা গুরুত্বপূর্ণ।|In learning to drive, patience matters.|গাড়ি চালানো শেখার ক্ষেত্রে ধৈর্য গুরুত্বপূর্ণ।
08-2|In writing a report, do not omit facts.|প্রতিবেদন লেখার সময় তথ্য বাদ দেবেন না।|In planning a trip, do not ignore costs.|ভ্রমণের পরিকল্পনায় খরচ উপেক্ষা করবেন না।
08-3|In booking the room, did you check the price?|ঘর বুক করার সময় দাম যাচাই করেছিলেন কি?|In writing the letter, did you check the address?|চিঠি লেখার সময় ঠিকানা যাচাই করেছিলেন কি?
08-4|In choosing a hotel, what did you compare?|হোটেল বাছার সময় কী তুলনা করেছিলেন?|In preparing the report, what did you check?|প্রতিবেদন তৈরির সময় কী যাচাই করেছিলেন?
09-1|Let her rest.|তাকে বিশ্রাম নিতে দিন।|Let them choose a seat.|তাদের আসন বেছে নিতে দিন।
09-2|Do not let him run here.|তাকে এখানে দৌড়াতে দেবেন না।|Do not let them enter yet.|তাদের এখনও ঢুকতে দেবেন না।
09-3|Can you let me explain?|আমাকে কি ব্যাখ্যা করতে দিতে পারেন?|Can you let them sit here?|তাদের কি এখানে বসতে দিতে পারেন?
09-4|Why did you let her wait?|তাকে অপেক্ষা করতে দিলেন কেন?|Why did you let them leave?|তাদের চলে যেতে দিলেন কেন?
10-1|We must arrive on time.|আমাদের সময়মতো পৌঁছাতেই হবে।|I must check the address.|আমাকে ঠিকানা যাচাই করতেই হবে।
10-2|We must not ignore the rules.|আমাদের নিয়ম উপেক্ষা করা চলবে না।|You must not touch that wire.|ওই তার ছোঁয়া চলবে না।
10-3|Must I bring my passport?|আমাকে কি পাসপোর্ট আনতেই হবে?|Must they wait outside?|তাদের কি বাইরে অপেক্ষা করতেই হবে?
10-4|When must I arrive?|আমাকে কখন পৌঁছাতেই হবে?|When must we submit the form?|আমাদের কখন ফরম জমা দিতেই হবে?
11-1|Please stop shouting.|দয়া করে চিৎকার বন্ধ করুন।|Please stop talking.|দয়া করে কথা বলা বন্ধ করুন।
11-2|Do not stop learning.|শেখা বন্ধ করবেন না।|Do not stop asking questions.|প্রশ্ন করা বন্ধ করবেন না।
11-3|Did he stop smoking?|তিনি কি ধূমপান বন্ধ করেছিলেন?|Did they stop talking?|তাঁরা কি কথা বলা বন্ধ করেছিলেন?
11-4|Why did she stop teaching?|তিনি পড়ানো বন্ধ করলেন কেন?|Why did they stop walking?|তাঁরা হাঁটা বন্ধ করলেন কেন?
12-1|He started reading yesterday.|তিনি গতকাল পড়া শুরু করেন।|We started preparing the report.|আমরা প্রতিবেদন তৈরি করা শুরু করলাম।
12-2|She did not start cooking until six.|তিনি ছয়টার আগে রান্না শুরু করেননি।|We did not start packing until noon.|আমরা দুপুরের আগে গোছানো শুরু করিনি।
12-3|Did she start working?|তিনি কি কাজ শুরু করেছিলেন?|Did they start packing?|তাঁরা কি গোছানো শুরু করেছিলেন?
12-4|When did he start driving?|তিনি কখন গাড়ি চালানো শুরু করেছিলেন?|When did you start working?|আপনি কখন কাজ শুরু করেছিলেন?
13-1|At the time of signing, check the date.|সই করার সময় তারিখ যাচাই করুন।|At the time of booking, ask about the price.|বুকিংয়ের সময় দাম জিজ্ঞাসা করুন।
13-2|At the time of signing, we did not know the deadline.|সই করার সময় আমরা সময়সীমা জানতাম না।|At the time of leaving, I did not have the key.|বের হওয়ার সময় আমার কাছে চাবি ছিল না।
13-3|At the time of booking, did you pay the deposit?|বুকিংয়ের সময় কি জামানত দিয়েছিলেন?|At the time of packing, did you check the list?|গোছানোর সময় কি তালিকা যাচাই করেছিলেন?
13-4|At the time of booking, what did you pay?|বুকিংয়ের সময় কী পরিশোধ করেছিলেন?|At the time of signing, what did you check?|সই করার সময় কী যাচাই করেছিলেন?
14-1|Go on reading until you finish.|শেষ না হওয়া পর্যন্ত পড়তে থাকুন।|Go on working until lunch.|দুপুরের খাবার পর্যন্ত কাজ চালিয়ে যান।
14-2|Do not go on shouting.|চিৎকার করতে থাকবেন না।|Do not go on arguing.|তর্ক করতে থাকবেন না।
14-3|Did she go on reading?|তিনি কি পড়তে থাকলেন?|Did he go on teaching?|তিনি কি পড়াতে থাকলেন?
14-4|Why did she go on working?|তিনি কেন কাজ চালিয়ে গেলেন?|Why did they go on arguing?|তাঁরা কেন তর্ক করতে থাকলেন?
15-1|If the bill has been paid, keep the receipt.|বিল পরিশোধ হয়ে থাকলে রসিদ রাখুন।|If the files have been checked, send them.|ফাইলগুলো যাচাই হয়ে থাকলে পাঠান।
15-2|If the door has not been locked, lock it.|দরজায় তালা দেওয়া না হয়ে থাকলে তালা দিন।|If the forms have not been signed, wait.|ফরমগুলোতে সই করা না হয়ে থাকলে অপেক্ষা করুন।
15-3|If the room has been cleaned, can we enter?|ঘর পরিষ্কার হয়ে থাকলে আমরা কি ঢুকতে পারি?|If the bill has been paid, can we go?|বিল পরিশোধ হয়ে থাকলে আমরা কি যেতে পারি?
15-4|If the form has been rejected, what should we do?|ফরম প্রত্যাখ্যাত হয়ে থাকলে আমাদের কী করা উচিত?|If the parcel has been delivered, where is it?|পার্সেল পৌঁছে থাকলে সেটি কোথায়?
16-1|This room is as large as yours.|এই ঘরটি আপনার ঘরের মতোই বড়।|This bag is as light as mine.|এই ব্যাগটি আমারটির মতোই হালকা।
16-2|This road is not as wide as that one.|এই রাস্তা ওইটির মতো চওড়া নয়।|This task is not as easy as the first one.|এই কাজটি প্রথমটির মতো সহজ নয়।
16-3|Is this bag as heavy as yours?|এই ব্যাগটি কি আপনারটির মতো ভারী?|Is this route as safe as the other one?|এই পথটি কি অন্যটির মতো নিরাপদ?
16-4|Which bag is as light as this one?|কোন ব্যাগটি এটির মতো হালকা?|Which room is as quiet as this one?|কোন ঘরটি এটির মতো শান্ত?
17-1|Most of my colleagues arrive early.|আমার অধিকাংশ সহকর্মী আগে আসেন।|Most of our guests speak English.|আমাদের অধিকাংশ অতিথি ইংরেজি বলেন।
17-2|Most of our neighbours do not work here.|আমাদের অধিকাংশ প্রতিবেশী এখানে কাজ করেন না।|Most of my friends do not drink coffee.|আমার অধিকাংশ বন্ধু কফি পান করেন না।
17-3|Do most of your friends study here?|আপনার অধিকাংশ বন্ধু কি এখানে পড়েন?|Do most of your guests arrive early?|আপনার অধিকাংশ অতিথি কি আগে আসেন?
17-4|Where do most of your friends work?|আপনার অধিকাংশ বন্ধু কোথায় কাজ করেন?|Where do most of your colleagues eat lunch?|আপনার অধিকাংশ সহকর্মী কোথায় দুপুরের খাবার খান?
18-1|Through regular practice, we improved.|নিয়মিত অনুশীলনের মাধ্যমে আমরা উন্নতি করেছি।|Through teamwork, we finished early.|দলগত কাজের মাধ্যমে আমরা আগে শেষ করেছি।
18-2|Through careful planning, we did not lose time.|সতর্ক পরিকল্পনার মাধ্যমে আমরা সময় নষ্ট করিনি।|Through daily practice, I no longer fear speaking.|দৈনিক অনুশীলনের মাধ্যমে কথা বলার ভয় কাটিয়েছি।
18-3|Can we learn through reading aloud?|জোরে পড়ার মাধ্যমে কি আমরা শিখতে পারি?|Can we improve through listening daily?|প্রতিদিন শোনার মাধ্যমে কি আমরা উন্নতি করতে পারি?
18-4|Through which channel did you receive the message?|কোন মাধ্যমে বার্তাটি পেয়েছিলেন?|Through which gate did you enter?|কোন ফটক দিয়ে ঢুকেছিলেন?
19-1|The plan was discussed with the client.|পরিকল্পনাটি গ্রাহকের সঙ্গে আলোচনা করা হয়েছিল।|The file was shared with the manager.|ফাইলটি ব্যবস্থাপকের সঙ্গে ভাগ করা হয়েছিল।
19-2|The report was not shared with the client.|প্রতিবেদনটি গ্রাহকের সঙ্গে ভাগ করা হয়নি।|The date was not discussed with us.|তারিখটি আমাদের সঙ্গে আলোচনা করা হয়নি।
19-3|Was the plan discussed with the team?|পরিকল্পনাটি কি দলের সঙ্গে আলোচনা করা হয়েছিল?|Was the photo shared with you?|ছবিটি কি আপনার সঙ্গে ভাগ করা হয়েছিল?
19-4|Who was the file shared with?|ফাইলটি কার সঙ্গে ভাগ করা হয়েছিল?|Who was the plan discussed with?|পরিকল্পনাটি কার সঙ্গে আলোচনা করা হয়েছিল?
20-1|With the door being open, we could enter.|দরজা খোলা থাকায় আমরা ঢুকতে পেরেছিলাম।|With the weather being fine, we walked.|আবহাওয়া ভালো থাকায় আমরা হাঁটলাম।
20-2|With the shop being closed, we did not buy anything.|দোকান বন্ধ থাকায় আমরা কিছু কিনিনি।|With the room being full, we did not enter.|ঘর ভর্তি থাকায় আমরা ঢুকিনি।
20-3|With the road being clear, can we leave now?|রাস্তা ফাঁকা থাকায় আমরা কি এখন বের হতে পারি?|With the manager being free, can we meet him?|ব্যবস্থাপক ফাঁকা থাকায় আমরা কি তাঁর সঙ্গে দেখা করতে পারি?
20-4|With the room being full, where should we sit?|ঘর ভর্তি থাকায় আমরা কোথায় বসব?|With the bus being late, what should we do?|বাস দেরি করায় আমাদের কী করা উচিত?
21-1|The form was signed by the owner.|ফরমে মালিক সই করেছিলেন।|The window was repaired by a worker.|জানালা একজন কর্মী মেরামত করেছিলেন।
21-2|The report was not written by me.|প্রতিবেদনটি আমি লিখিনি।|The bill was not paid by the buyer.|বিলটি ক্রেতা পরিশোধ করেননি।
21-3|Was the form signed by the owner?|ফরমে কি মালিক সই করেছিলেন?|Was the door opened by the guard?|দরজা কি প্রহরী খুলেছিলেন?
21-4|Who was the report written by?|প্রতিবেদনটি কে লিখেছিলেন?|Who was the bill paid by?|বিলটি কে পরিশোধ করেছিলেন?
22-1|The letter was sent from the branch.|চিঠিটি শাখা থেকে পাঠানো হয়েছিল।|The payment was received from the client.|টাকা গ্রাহকের কাছ থেকে পাওয়া গিয়েছিল।
22-2|The message was not sent from my phone.|বার্তাটি আমার ফোন থেকে পাঠানো হয়নি।|The goods were not received from the supplier.|পণ্যগুলো সরবরাহকারীর কাছ থেকে পাওয়া যায়নি।
22-3|Was the parcel sent from Dhaka?|পার্সেলটি কি ঢাকা থেকে পাঠানো হয়েছিল?|Was the letter received from the bank?|চিঠিটি কি ব্যাংক থেকে পাওয়া গিয়েছিল?
22-4|Where was the parcel sent from?|পার্সেলটি কোথা থেকে পাঠানো হয়েছিল?|Where was the report received from?|প্রতিবেদনটি কোথা থেকে পাওয়া গিয়েছিল?
23-1|I like your speaking clearly.|আপনি স্পষ্টভাবে বললে আমার ভালো লাগে।|I like his helping others.|তিনি অন্যদের সাহায্য করলে আমার ভালো লাগে।
23-2|I do not like his arriving late.|তিনি দেরি করে এলে আমার ভালো লাগে না।|I do not like their shouting.|তাঁরা চিৎকার করলে আমার ভালো লাগে না।
23-3|Do you like her singing?|তিনি গান গাইলে কি আপনার ভালো লাগে?|Do you like our working together?|আমরা একসঙ্গে কাজ করলে কি আপনার ভালো লাগে?
23-4|Why do you like his teaching here?|তিনি এখানে পড়ালে আপনার ভালো লাগে কেন?|Why do you like my reading aloud?|আমি জোরে পড়লে আপনার ভালো লাগে কেন?
24-1|The bill having been paid, we left.|বিল পরিশোধ হয়ে যাওয়ার পর আমরা বের হলাম।|The room having been cleaned, we entered.|ঘর পরিষ্কার হওয়ার পর আমরা ঢুকলাম।
24-2|The door having been locked, we did not enter.|দরজায় তালা দেওয়া হওয়ায় আমরা ঢুকিনি।|The order having been cancelled, we did not travel.|অর্ডার বাতিল হওয়ায় আমরা ভ্রমণ করিনি।
24-3|The form having been signed, can we submit it?|ফরমে সই হয়ে যাওয়ায় আমরা কি জমা দিতে পারি?|The report having been checked, can we send it?|প্রতিবেদন যাচাই হওয়ায় আমরা কি পাঠাতে পারি?
24-4|The room having been cleaned, what remains?|ঘর পরিষ্কার হওয়ার পর কী বাকি আছে?|The report having been sent, what should we do next?|প্রতিবেদন পাঠানোর পর আমাদের কী করা উচিত?
25-1|I know a driver who works here.|আমি এমন একজন চালককে চিনি যিনি এখানে কাজ করেন।|I have a friend who speaks Bengali.|আমার একজন বন্ধু আছেন যিনি বাংলা বলেন।
25-2|I know a teacher who does not use a phone in class.|আমি এমন একজন শিক্ষককে চিনি যিনি শ্রেণিকক্ষে ফোন ব্যবহার করেন না।|I have a friend who does not eat fish.|আমার একজন বন্ধু আছেন যিনি মাছ খান না।
25-3|Do you know anyone who works here?|আপনি কি এমন কাউকে চেনেন যিনি এখানে কাজ করেন?|Do you know anyone who repairs phones?|আপনি কি এমন কাউকে চেনেন যিনি ফোন মেরামত করেন?
25-4|Who is the doctor who works here?|এখানে কাজ করেন যে ডাক্তার, তিনি কে?|Who is the person who called you?|আপনাকে যে ব্যক্তি ফোন করেছিলেন, তিনি কে?
26-1|I cannot enter without a key.|চাবি ছাড়া আমি ঢুকতে পারি না।|I cannot read without my glasses.|চশমা ছাড়া আমি পড়তে পারি না।
26-2|We cannot leave without our tickets.|টিকিট ছাড়া আমরা যেতে পারি না।|I cannot work without my phone.|ফোন ছাড়া আমি কাজ করতে পারি না।
26-3|Can you travel without a guide?|আপনি কি গাইড ছাড়া ভ্রমণ করতে পারেন?|Can you cook without oil?|আপনি কি তেল ছাড়া রান্না করতে পারেন?
26-4|How can we enter without a key?|চাবি ছাড়া আমরা কীভাবে ঢুকতে পারি?|How can I call without a phone?|ফোন ছাড়া আমি কীভাবে ফোন করব?
27-1|She went out without taking her bag.|তিনি ব্যাগ না নিয়েই বের হলেন।|He signed without reading the form.|তিনি ফরম না পড়েই সই করলেন।
27-2|Do not buy without checking the price.|দাম যাচাই না করে কিনবেন না।|Do not sign without reading the terms.|শর্ত না পড়ে সই করবেন না।
27-3|Can you travel without booking a room?|ঘর বুক না করে কি ভ্রমণ করতে পারেন?|Can you pay without using cash?|নগদ টাকা ব্যবহার না করে কি পরিশোধ করতে পারেন?
27-4|Why did she leave without saying goodbye?|তিনি বিদায় না জানিয়ে কেন চলে গেলেন?|Why did you sign without reading the form?|ফরম না পড়ে আপনি কেন সই করলেন?
28-1|The trip was cancelled because of rain.|বৃষ্টির কারণে ভ্রমণ বাতিল হয়েছিল।|We arrived late because of traffic.|যানজটের কারণে আমরা দেরিতে পৌঁছালাম।
28-2|We did not walk because of the rain.|বৃষ্টির কারণে আমরা হাঁটিনি।|He did not come because of illness.|অসুস্থতার কারণে তিনি আসেননি।
28-3|Was the meeting cancelled because of the storm?|ঝড়ের কারণে কি সভা বাতিল হয়েছিল?|Was the road closed because of flooding?|বন্যার কারণে কি রাস্তা বন্ধ ছিল?
28-4|What happened because of the delay?|বিলম্বের কারণে কী ঘটেছিল?|What happened because of the rain?|বৃষ্টির কারণে কী ঘটেছিল?
29-1|Thank you for waiting.|অপেক্ষা করার জন্য ধন্যবাদ।|Thank you for calling.|ফোন করার জন্য ধন্যবাদ।
29-2|Do not blame him for asking questions.|প্রশ্ন করার জন্য তাকে দোষ দেবেন না।|Do not blame them for leaving early.|আগে চলে যাওয়ার জন্য তাদের দোষ দেবেন না।
29-3|Did you thank her for waiting?|অপেক্ষা করার জন্য তাঁকে ধন্যবাদ দিয়েছিলেন কি?|Did you thank him for calling?|ফোন করার জন্য তাঁকে ধন্যবাদ দিয়েছিলেন কি?
29-4|What did he thank you for doing?|কী করার জন্য তিনি আপনাকে ধন্যবাদ দিয়েছিলেন?|What did they thank her for doing?|কী করার জন্য তাঁরা তাকে ধন্যবাদ দিয়েছিলেন?
30-1|This gift is for my mother.|এই উপহারটি আমার মায়ের জন্য।|This seat is for you.|এই আসনটি আপনার জন্য।
30-2|This gift is not for him.|এই উপহারটি তাঁর জন্য নয়।|These tickets are not for us.|এই টিকিটগুলো আমাদের জন্য নয়।
30-3|Is this letter for me?|এই চিঠি কি আমার জন্য?|Is this gift for her?|এই উপহার কি তাঁর জন্য?
30-4|Who is this letter for?|এই চিঠি কার জন্য?|Who is this seat for?|এই আসন কার জন্য?
31-1|Thank you for being honest.|সৎ থাকার জন্য ধন্যবাদ।|Thank you for being kind.|দয়ালু হওয়ার জন্য ধন্যবাদ।
31-2|Do not criticise her for being quiet.|চুপচাপ থাকার জন্য তার সমালোচনা করবেন না।|Do not blame him for being tired.|ক্লান্ত থাকার জন্য তাকে দোষ দেবেন না।
31-3|Did you thank him for being patient?|ধৈর্য ধরার জন্য তাঁকে ধন্যবাদ দিয়েছিলেন কি?|Did she thank you for being kind?|দয়ালু হওয়ার জন্য তিনি কি আপনাকে ধন্যবাদ দিয়েছিলেন?
31-4|Why did she apologise for being rude?|অভদ্র হওয়ার জন্য তিনি কেন ক্ষমা চাইলেন?|Why did you apologise for being late?|দেরি করার জন্য আপনি কেন ক্ষমা চাইলেন?
32-1|Besides cooking, he cleans the house.|রান্না ছাড়াও তিনি বাড়ি পরিষ্কার করেন।|Besides studying, I help my family.|পড়াশোনা ছাড়াও আমি পরিবারকে সাহায্য করি।
32-2|Besides reading, I do not do much at night.|পড়া ছাড়া রাতে আমি তেমন কিছু করি না।|Besides walking, he does not exercise much.|হাঁটা ছাড়া তিনি তেমন ব্যায়াম করেন না।
32-3|Besides cooking, do you bake?|রান্না ছাড়াও কি বেক করেন?|Besides studying, do you work?|পড়াশোনার পাশাপাশি কি কাজ করেন?
32-4|Besides reading, what do you enjoy?|পড়া ছাড়াও কী উপভোগ করেন?|Besides teaching, what do you do?|পড়ানো ছাড়াও কী করেন?
33-1|After eating lunch, I called her.|দুপুরের খাবার খেয়ে আমি তাকে ফোন করলাম।|After reading the letter, he smiled.|চিঠি পড়ার পর তিনি হাসলেন।
33-2|I did not sleep after drinking coffee.|কফি পান করার পর আমি ঘুমাইনি।|She did not reply after reading the message.|বার্তা পড়ার পর তিনি জবাব দেননি।
33-3|Did you rest after working?|কাজ করার পর কি বিশ্রাম নিয়েছিলেন?|Did she call after leaving?|বের হওয়ার পর কি তিনি ফোন করেছিলেন?
33-4|What did he do after eating?|খাওয়ার পর তিনি কী করেছিলেন?|What did you do after arriving?|পৌঁছানোর পর আপনি কী করেছিলেন?
34-1|Check the price before buying.|কেনার আগে দাম যাচাই করুন।|Read the form before signing.|সই করার আগে ফরম পড়ুন।
34-2|Do not leave before checking the door.|দরজা যাচাই না করে চলে যাবেন না।|Do not pay before checking the bill.|বিল যাচাই না করে টাকা দেবেন না।
34-3|Did you read the form before signing?|সই করার আগে কি ফরম পড়েছিলেন?|Did she call before leaving?|বের হওয়ার আগে কি তিনি ফোন করেছিলেন?
34-4|What should I read before signing?|সই করার আগে আমার কী পড়া উচিত?|What should we pack before travelling?|ভ্রমণের আগে আমাদের কী গোছানো উচিত?
35-1|I am against wasting food.|আমি খাবার নষ্ট করার বিপক্ষে।|We are against raising the fee.|আমরা ফি বাড়ানোর বিপক্ষে।
35-2|I am not against waiting.|আমি অপেক্ষা করার বিপক্ষে নই।|We are not against changing the plan.|আমরা পরিকল্পনা বদলানোর বিপক্ষে নই।
35-3|Are you against changing the date?|আপনি কি তারিখ বদলানোর বিপক্ষে?|Are they against raising the fee?|তাঁরা কি ফি বাড়ানোর বিপক্ষে?
35-4|Why are you against waiting?|আপনি অপেক্ষা করার বিপক্ষে কেন?|Why is she against changing the plan?|তিনি পরিকল্পনা বদলানোর বিপক্ষে কেন?
36-1|He may have forgotten the date.|তিনি হয়তো তারিখ ভুলে গেছেন।|They may have left early.|তাঁরা হয়তো আগে চলে গেছেন।
36-2|He may not have seen the message.|তিনি হয়তো বার্তাটি দেখেননি।|They may not have paid the bill.|তাঁরা হয়তো বিল পরিশোধ করেননি।
36-3|She may have stayed because it was raining.|বৃষ্টি হচ্ছিল বলে তিনি হয়তো থেকে গেছেন।|He may have called because he needed help.|সাহায্য দরকার ছিল বলে তিনি হয়তো ফোন করেছিলেন।
36-4|Why might he have forgotten the date?|তিনি কেন তারিখ ভুলে থাকতে পারেন?|Why might they have left early?|তাঁরা কেন আগে চলে গিয়ে থাকতে পারেন?
37-1|She may have been tired.|তিনি হয়তো ক্লান্ত ছিলেন।|They may have been ill.|তাঁরা হয়তো অসুস্থ ছিলেন।
37-2|She may not have been free.|তিনি হয়তো ফাঁকা ছিলেন না।|They may not have been aware.|তাঁরা হয়তো বিষয়টি জানতেন না।
37-3|He may have been busy then.|তিনি তখন হয়তো ব্যস্ত ছিলেন।|They may have been tired then.|তাঁরা তখন হয়তো ক্লান্ত ছিলেন।
37-4|How might she have been so patient?|তিনি কীভাবে এত ধৈর্যশীল থাকতে পেরেছিলেন?|How might they have been so calm?|তাঁরা কীভাবে এত শান্ত থাকতে পেরেছিলেন?
38-1|You may sit here.|আপনি এখানে বসতে পারেন।|You may use my pen.|আপনি আমার কলম ব্যবহার করতে পারেন।
38-2|You may not park here.|আপনি এখানে গাড়ি রাখতে পারবেন না।|You may not use this phone.|আপনি এই ফোন ব্যবহার করতে পারবেন না।
38-3|May I sit here?|আমি কি এখানে বসতে পারি?|May I come in?|আমি কি ভেতরে আসতে পারি?
38-4|When may I leave?|আমি কখন বের হতে পারি?|When may I call you?|আমি কখন আপনাকে ফোন করতে পারি?
39-1|I can speak English.|আমি ইংরেজি বলতে পারি।|We can help you.|আমরা আপনাকে সাহায্য করতে পারি।
39-2|I cannot find my key.|আমি আমার চাবি খুঁজে পাচ্ছি না।|She cannot come today.|তিনি আজ আসতে পারবেন না।
39-3|Can you open the door?|আপনি কি দরজা খুলতে পারেন?|Can she read this?|তিনি কি এটি পড়তে পারেন?
39-4|How can we reach the station?|আমরা কীভাবে স্টেশনে পৌঁছাতে পারি?|How can I improve my English?|আমি কীভাবে আমার ইংরেজি উন্নত করতে পারি?
40-1|During the night, some staff can be working while others rest.|রাতে কিছু কর্মী কাজ করতে পারেন যখন অন্যরা বিশ্রাম নেন।|At noon, some students can be studying while others eat.|দুপুরে কিছু শিক্ষার্থী পড়তে পারে যখন অন্যরা খায়।
40-2|She cannot be working now.|তিনি এখন কাজ করছেন, তা হতে পারে না।|They cannot be travelling today.|তাঁরা আজ ভ্রমণ করছেন, তা হতে পারে না।
40-3|Can he be reading upstairs?|তিনি কি ওপরতলায় পড়ছেন বলে মনে হয়?|Can they be studying now?|তাঁরা কি এখন পড়ছেন বলে মনে হয়?
40-4|Why might she be crying?|তিনি কেন কাঁদছেন বলে মনে হয়?|Why might he be calling now?|তিনি এখন কেন ফোন করছেন বলে মনে হয়?
41-1|The road can be dangerous.|রাস্তাটি বিপজ্জনক হতে পারে।|The weather can be cold.|আবহাওয়া ঠান্ডা হতে পারে।
41-2|This price cannot be right.|এই দামটি সঠিক হতে পারে না।|That story cannot be true.|ওই গল্পটি সত্য হতে পারে না।
41-3|Can the weather be cold here?|এখানে আবহাওয়া কি ঠান্ডা হতে পারে?|Can this task be easy?|এই কাজটি কি সহজ হতে পারে?
41-4|How cold can it be here?|এখানে কতটা ঠান্ডা হতে পারে?|How heavy can this bag be?|এই ব্যাগটি কতটা ভারী হতে পারে?
42-1|The room will be ready soon.|ঘরটি শিগগির প্রস্তুত হবে।|She will be our guide.|তিনি আমাদের গাইড হবেন।
42-2|The trip will not be expensive.|ভ্রমণটি ব্যয়বহুল হবে না।|He will not be our driver.|তিনি আমাদের চালক হবেন না।
42-3|Will the shop be open tomorrow?|দোকানটি কি আগামীকাল খোলা থাকবে?|Will the task be difficult?|কাজটি কি কঠিন হবে?
42-4|When will the room be ready?|ঘরটি কখন প্রস্তুত হবে?|When will you be free?|আপনি কখন ফাঁকা থাকবেন?
43-1|I will be travelling tomorrow.|আমি আগামীকাল ভ্রমণ করতে থাকব।|She will be studying at nine.|তিনি নয়টার সময় পড়তে থাকবেন।
43-2|I will not be travelling tomorrow.|আমি আগামীকাল ভ্রমণে থাকব না।|She will not be working tonight.|তিনি আজ রাতে কাজ করবেন না।
43-3|Will you be working tonight?|আপনি কি আজ রাতে কাজ করবেন?|Will she be studying at noon?|তিনি কি দুপুরে পড়বেন?
43-4|What will she be doing tomorrow?|তিনি আগামীকাল কী করতে থাকবেন?|What will they be discussing at noon?|তাঁরা দুপুরে কী নিয়ে আলোচনা করবেন?
44-1|You will want to read the terms.|আপনি শর্তগুলো পড়তে চাইবেন।|She will want to see the report.|তিনি প্রতিবেদনটি দেখতে চাইবেন।
44-2|He will not want to travel alone.|তিনি একা ভ্রমণ করতে চাইবেন না।|They will not want to pay more.|তাঁরা বেশি টাকা দিতে চাইবেন না।
44-3|Will she want to meet us?|তিনি কি আমাদের সঙ্গে দেখা করতে চাইবেন?|Will you want to rest later?|আপনি কি পরে বিশ্রাম নিতে চাইবেন?
44-4|What will she want to buy?|তিনি কী কিনতে চাইবেন?|What will they want to change?|তাঁরা কী বদলাতে চাইবেন?
45-1|I will let her speak.|আমি তাকে কথা বলতে দেব।|We will let them choose.|আমরা তাদের বেছে নিতে দেব।
45-2|I will not let him leave alone.|আমি তাকে একা যেতে দেব না।|We will not let them wait outside.|আমরা তাদের বাইরে অপেক্ষা করতে দেব না।
45-3|Will you let her rest?|আপনি কি তাকে বিশ্রাম নিতে দেবেন?|Will they let us enter?|তাঁরা কি আমাদের ঢুকতে দেবেন?
45-4|When will you let me speak?|আপনি কখন আমাকে কথা বলতে দেবেন?|When will they let us leave?|তাঁরা কখন আমাদের বের হতে দেবেন?
46-1|I should have checked the date.|আমার তারিখ যাচাই করা উচিত ছিল।|We should have left earlier.|আমাদের আরও আগে বের হওয়া উচিত ছিল।
46-2|I should not have paid so much.|আমার এত টাকা দেওয়া উচিত হয়নি।|We should not have ignored the warning.|আমাদের সতর্কতা উপেক্ষা করা উচিত হয়নি।
46-3|Should I have checked the price?|আমার কি দাম যাচাই করা উচিত ছিল?|Should they have waited?|তাঁদের কি অপেক্ষা করা উচিত ছিল?
46-4|What should we have checked?|আমাদের কী যাচাই করা উচিত ছিল?|What should she have said?|তাঁর কী বলা উচিত ছিল?
47-1|He could be working upstairs.|তিনি হয়তো ওপরতলায় কাজ করছেন।|They could be waiting for us.|তাঁরা হয়তো আমাদের জন্য অপেক্ষা করছেন।
47-2|He could be sleeping now.|তিনি হয়তো এখন ঘুমাচ্ছেন।|They could be travelling today.|তাঁরা হয়তো আজ ভ্রমণ করছেন।
47-3|Could she be studying now?|তিনি কি এখন পড়ছেন বলে মনে হয়?|Could they be waiting for the bus?|তাঁরা কি বাসের জন্য অপেক্ষা করছেন বলে মনে হয়?
47-4|What could he be reading?|তিনি কী পড়ছেন বলে মনে হয়?|What could she be preparing?|তিনি কী তৈরি করছেন বলে মনে হয়?
48-1|I would choose the cheaper one.|আমি সস্তাটি বেছে নিতাম।|We would wait a little longer.|আমরা আরও কিছুক্ষণ অপেক্ষা করতাম।
48-2|I would not buy that car.|আমি ওই গাড়ি কিনতাম না।|We would not change the plan.|আমরা পরিকল্পনা বদলাতাম না।
48-3|Would you open the window?|আপনি কি জানালা খুলবেন?|Would you send me a copy?|আপনি কি আমাকে একটি কপি পাঠাবেন?
48-4|What would she say?|তিনি কী বলতেন?|What would you do?|আপনি কী করতেন?
49-1|I will be able to attend tomorrow.|আমি আগামীকাল উপস্থিত থাকতে পারব।|She will be able to drive soon.|তিনি শিগগির গাড়ি চালাতে পারবেন।
49-2|We are not able to pay today.|আমরা আজ পরিশোধ করতে পারছি না।|He is not able to walk far.|তিনি দূরে হাঁটতে পারছেন না।
49-3|Will she be able to come?|তিনি কি আসতে পারবেন?|Will they be able to finish today?|তাঁরা কি আজ শেষ করতে পারবেন?
49-4|When will you be able to call?|আপনি কখন ফোন করতে পারবেন?|When will they be able to start?|তাঁরা কখন শুরু করতে পারবেন?
50-1|He is quick at finding mistakes.|তিনি দ্রুত ভুল খুঁজে বের করেন।|She is quick at typing emails.|তিনি দ্রুত ইমেইল টাইপ করেন।
50-2|I am not quick at reading maps.|আমি মানচিত্র পড়তে ততটা দ্রুত নই।|He is not quick at learning names.|তিনি নাম শিখতে ততটা দ্রুত নন।
50-3|Is he quick at solving problems?|তিনি কি দ্রুত সমস্যা সমাধান করেন?|Are you quick at typing?|আপনি কি দ্রুত টাইপ করেন?
50-4|Why is she quick at learning words?|তিনি এত দ্রুত শব্দ শেখেন কেন?|Why are they quick at finding answers?|তাঁরা এত দ্রুত উত্তর খুঁজে পান কেন?
51-1|I have something to show you.|আপনাকে দেখানোর মতো আমার কিছু আছে।|We have something to discuss.|আমাদের আলোচনা করার কিছু আছে।
51-2|I have nothing to hide.|আমার লুকানোর কিছু নেই।|We have nothing to report.|আমাদের জানানোর কিছু নেই।
51-3|Do you have something to show me?|আমাকে দেখানোর মতো আপনার কিছু আছে কি?|Does she have something to add?|তাঁর যোগ করার কিছু আছে কি?
51-4|What do you have to tell us?|আমাদের বলার মতো আপনার কী আছে?|What does she have to show me?|আমাকে দেখানোর মতো তাঁর কী আছে?
52-1|It is time to leave.|বের হওয়ার সময় হয়েছে।|It is time to eat lunch.|দুপুরের খাবার খাওয়ার সময় হয়েছে।
52-2|It is not time to start yet.|এখনও শুরু করার সময় হয়নি।|It is not time to pay yet.|এখনও টাকা দেওয়ার সময় হয়নি।
52-3|Is it time to leave?|বের হওয়ার সময় কি হয়েছে?|Is it time to eat?|খাওয়ার সময় কি হয়েছে?
52-4|What is it time to do?|এখন কী করার সময় হয়েছে?|What is it time to discuss?|এখন কী আলোচনা করার সময় হয়েছে?
53-1|There is no need to wait.|অপেক্ষা করার দরকার নেই।|There is no need to worry.|দুশ্চিন্তার দরকার নেই।
53-2|There is no need to pay today.|আজ টাকা দেওয়ার দরকার নেই।|There is no need to print the form.|ফরম প্রিন্ট করার দরকার নেই।
53-3|Is there any need to call?|ফোন করার কোনো দরকার আছে কি?|Is there any need to book early?|আগে বুক করার কোনো দরকার আছে কি?
53-4|Why is there no need to wait?|অপেক্ষা করার দরকার নেই কেন?|Why is there no need to pay today?|আজ টাকা দেওয়ার দরকার নেই কেন?
54-1|Let us check the details.|চলুন বিস্তারিত যাচাই করি।|Let us start the meeting.|চলুন সভা শুরু করি।
54-2|Let's take a break.|চলুন একটু বিরতি নিই।|Let's discuss the plan.|চলুন পরিকল্পনাটি আলোচনা করি।
54-3|Shall we go now?|আমরা কি এখন যাব?|Shall we meet tomorrow?|আমরা কি আগামীকাল দেখা করব?
54-4|What shall we eat?|আমরা কী খাব?|What shall we do next?|আমরা এরপর কী করব?
55-1|Let us not forget the date.|চলুন তারিখটি না ভুলি।|Let us not rush.|চলুন তাড়াহুড়ো না করি।
55-2|Let's not change the plan.|চলুন পরিকল্পনা না বদলাই।|Let's not waste food.|চলুন খাবার নষ্ট না করি।
55-3|Let's not start until everyone arrives.|সবাই না আসা পর্যন্ত চলুন শুরু না করি।|Let's not pay until we check the bill.|বিল যাচাই না করা পর্যন্ত চলুন টাকা না দিই।
55-4|Why don't we walk instead?|তার বদলে চলুন হেঁটে যাই?|Why don't we call instead?|তার বদলে চলুন ফোন করি?
56-1|It is unwise to drive when tired.|ক্লান্ত অবস্থায় গাড়ি চালানো বুদ্ধিমানের কাজ নয়।|It is risky to sign without reading.|না পড়ে সই করা ঝুঁকিপূর্ণ।
56-2|It is unwise to waste time.|সময় নষ্ট করা বুদ্ধিমানের কাজ নয়।|It is unwise to ignore warnings.|সতর্কতা উপেক্ষা করা বুদ্ধিমানের কাজ নয়।
56-3|Is it bad to arrive late?|দেরিতে পৌঁছানো কি খারাপ?|Is it bad to interrupt people?|মানুষের কথায় বাধা দেওয়া কি খারাপ?
56-4|Why is it bad to waste food?|খাবার নষ্ট করা কেন খারাপ?|Why is it bad to ignore advice?|পরামর্শ উপেক্ষা করা কেন খারাপ?
57-1|I am used to waking up early.|আমি তাড়াতাড়ি ঘুম থেকে উঠতে অভ্যস্ত।|She is used to travelling alone.|তিনি একা ভ্রমণে অভ্যস্ত।
57-2|I am not used to driving at night.|আমি রাতে গাড়ি চালাতে অভ্যস্ত নই।|He is not used to speaking in public.|তিনি জনসমক্ষে কথা বলতে অভ্যস্ত নন।
57-3|Are you used to working here?|আপনি কি এখানে কাজ করতে অভ্যস্ত?|Is she used to travelling alone?|তিনি কি একা ভ্রমণে অভ্যস্ত?
57-4|What are you used to drinking in the morning?|সকালে কী পান করতে আপনি অভ্যস্ত?|What is she used to eating for lunch?|দুপুরে কী খেতে তিনি অভ্যস্ত?
58-1|I used to work at the bank.|আমি আগে ব্যাংকে কাজ করতাম।|She used to walk to school.|তিনি আগে হেঁটে স্কুলে যেতেন।
58-2|I did not use to eat fish.|আমি আগে মাছ খেতাম না।|He did not use to drive.|তিনি আগে গাড়ি চালাতেন না।
58-3|Did she use to teach here?|তিনি কি আগে এখানে পড়াতেন?|Did you use to play football?|আপনি কি আগে ফুটবল খেলতেন?
58-4|Where did you use to live?|আপনি আগে কোথায় থাকতেন?|Where did he use to study?|তিনি আগে কোথায় পড়তেন?
59-1|You will get used to working here.|আপনি এখানে কাজ করতে অভ্যস্ত হয়ে যাবেন।|She will get used to waking up early.|তিনি তাড়াতাড়ি উঠতে অভ্যস্ত হয়ে যাবেন।
59-2|I have not got used to waking up early.|আমি এখনও তাড়াতাড়ি উঠতে অভ্যস্ত হইনি।|She has not got used to working at night.|তিনি এখনও রাতে কাজ করতে অভ্যস্ত হননি।
59-3|Have you got used to speaking English?|আপনি কি ইংরেজি বলতে অভ্যস্ত হয়ে গেছেন?|Has she got used to driving here?|তিনি কি এখানে গাড়ি চালাতে অভ্যস্ত হয়েছেন?
59-4|How did she get used to waking up early?|তিনি কীভাবে তাড়াতাড়ি উঠতে অভ্যস্ত হলেন?|How did you get used to travelling alone?|আপনি কীভাবে একা ভ্রমণে অভ্যস্ত হলেন?
60-1|Send me a message as soon as you finish.|শেষ করামাত্র আমাকে বার্তা পাঠান।|Tell me as soon as she calls.|তিনি ফোন করামাত্র আমাকে বলুন।
60-2|As soon as the meeting ended, I left and did not return.|সভা শেষ হওয়ামাত্র আমি চলে গেলাম এবং আর ফিরিনি।|As soon as she arrived, we started and did not stop.|তিনি পৌঁছামাত্র আমরা শুরু করলাম এবং আর থামিনি।
60-3|As soon as he arrives, can we start?|তিনি পৌঁছামাত্র কি আমরা শুরু করতে পারি?|As soon as you pay, can we leave?|আপনি টাকা দেওয়ামাত্র কি আমরা বের হতে পারি?
60-4|What will she do as soon as she finishes?|শেষ করামাত্র তিনি কী করবেন?|What will they do as soon as they arrive?|পৌঁছামাত্র তাঁরা কী করবেন?
61-1|Even though I was tired, I worked.|ক্লান্ত থাকলেও আমি কাজ করেছি।|Even though it was late, we waited.|দেরি হলেও আমরা অপেক্ষা করেছি।
61-2|Even though it was raining, we did not cancel the trip.|বৃষ্টি হলেও আমরা ভ্রমণ বাতিল করিনি।|Even though he was tired, he did not stop.|তিনি ক্লান্ত হলেও থামেননি।
61-3|Even though it is cold, can we walk?|ঠান্ডা হলেও কি আমরা হাঁটতে পারি?|Even though she is busy, can we call her?|তিনি ব্যস্ত হলেও কি তাঁকে ফোন করতে পারি?
61-4|Why did she work even though she was tired?|ক্লান্ত থাকা সত্ত্বেও তিনি কেন কাজ করলেন?|Why did they leave even though it was late?|দেরি হওয়া সত্ত্বেও তাঁরা কেন চলে গেলেন?
62-1|Despite the rain, we walked home.|বৃষ্টি সত্ত্বেও আমরা হেঁটে বাড়ি ফিরেছি।|Despite feeling tired, she worked.|ক্লান্তি সত্ত্বেও তিনি কাজ করেছেন।
62-2|Despite the delay, we did not complain.|বিলম্ব সত্ত্বেও আমরা অভিযোগ করিনি।|Despite the noise, he did not stop reading.|শব্দ সত্ত্বেও তিনি পড়া বন্ধ করেননি।
62-3|Despite feeling nervous, can you speak?|নার্ভাস লাগলেও কি বলতে পারবেন?|Despite being busy, can she help us?|ব্যস্ত হলেও কি তিনি সাহায্য করতে পারবেন?
62-4|Why did you go despite the rain?|বৃষ্টি সত্ত্বেও আপনি কেন গেলেন?|Why did they wait despite the delay?|বিলম্ব সত্ত্বেও তাঁরা কেন অপেক্ষা করলেন?
63-1|I read daily in order to learn.|শেখার জন্য আমি প্রতিদিন পড়ি।|We called in order to confirm the booking.|বুকিং নিশ্চিত করার জন্য আমরা ফোন করেছি।
63-2|I wrote it down in order not to forget.|যাতে না ভুলি, তাই লিখে রেখেছি।|We spoke quietly in order not to disturb her.|তাকে বিরক্ত না করতে আমরা আস্তে কথা বলেছি।
63-3|Did you leave early in order to catch the bus?|বাস ধরার জন্য কি আগে বের হয়েছিলেন?|Did she call in order to ask for help?|সাহায্য চাওয়ার জন্য কি তিনি ফোন করেছিলেন?
63-4|In order to learn, what should I read?|শেখার জন্য আমার কী পড়া উচিত?|In order to save time, what should we change?|সময় বাঁচাতে আমাদের কী বদলানো উচিত?
64-1|Leave early so that you can catch the bus.|আগে বের হন যাতে বাস ধরতে পারেন।|Speak slowly so that I can understand.|ধীরে বলুন যাতে আমি বুঝতে পারি।
64-2|Leave early so that you will not be late.|আগে বের হন যাতে দেরি না হয়।|Keep the receipt so that you will not lose the proof.|রসিদ রাখুন যাতে প্রমাণ হারিয়ে না ফেলেন।
64-3|Can you write it down so that I can read it?|আপনি কি লিখে রাখতে পারেন যাতে আমি পড়তে পারি?|Can we leave early so that we can arrive on time?|আমরা কি আগে বের হতে পারি যাতে সময়মতো পৌঁছাই?
64-4|What should I say so that she understands?|তিনি যেন বুঝতে পারেন সে জন্য আমার কী বলা উচিত?|What should we bring so that everyone can work?|সবাই যাতে কাজ করতে পারে সে জন্য কী আনা উচিত?
65-1|I prefer reading rather than watching television.|টেলিভিশন দেখার চেয়ে আমি পড়তে পছন্দ করি।|I prefer cooking rather than ordering food.|খাবার অর্ডার করার চেয়ে আমি রান্না করতে পছন্দ করি।
65-2|Rather than driving, we took the train.|গাড়ি চালানোর বদলে আমরা ট্রেনে গেলাম।|Rather than calling, she sent a message.|ফোন করার বদলে তিনি বার্তা পাঠালেন।
65-3|Do you prefer walking rather than driving?|গাড়ি চালানোর চেয়ে কি হাঁটতে বেশি পছন্দ করেন?|Do you prefer cooking rather than ordering food?|খাবার অর্ডার করার চেয়ে কি রান্না বেশি পছন্দ করেন?
65-4|Why did she write rather than calling?|ফোন করার বদলে তিনি কেন লিখলেন?|Why did they wait rather than leaving?|চলে যাওয়ার বদলে তাঁরা কেন অপেক্ষা করলেন?
66-1|Walk instead of taking the bus.|বাস নেওয়ার বদলে হাঁটুন।|Call instead of sending a letter.|চিঠি পাঠানোর বদলে ফোন করুন।
66-2|Instead of waiting, start working.|অপেক্ষা করার বদলে কাজ শুরু করুন।|Instead of arguing, listen carefully.|তর্ক করার বদলে মনোযোগ দিয়ে শুনুন।
66-3|Can we call instead of writing?|লেখার বদলে কি ফোন করতে পারি?|Can we repair it instead of buying a new one?|নতুনটি কেনার বদলে কি এটি মেরামত করতে পারি?
66-4|Why did she walk instead of driving?|গাড়ি চালানোর বদলে তিনি কেন হাঁটলেন?|Why did they wait instead of leaving?|চলে যাওয়ার বদলে তাঁরা কেন অপেক্ষা করলেন?
67-1|I would rather stay home.|আমি বরং বাড়িতে থাকতে চাই।|We would rather take the train.|আমরা বরং ট্রেনে যেতে চাই।
67-2|I would rather not pay today.|আমি বরং আজ টাকা দিতে চাই না।|She would rather not speak now.|তিনি বরং এখন কথা বলতে চান না।
67-3|Would you rather walk?|আপনি কি বরং হাঁটতে চান?|Would they rather meet tomorrow?|তাঁরা কি বরং আগামীকাল দেখা করতে চান?
67-4|Which seat would you rather choose?|আপনি বরং কোন আসনটি বেছে নিতে চান?|Which date would she rather choose?|তিনি বরং কোন তারিখটি বেছে নিতে চান?
68-1|She has been working since morning.|তিনি সকাল থেকে কাজ করছেন।|We have been waiting for ten minutes.|আমরা দশ মিনিট ধরে অপেক্ষা করছি।
68-2|I have not been feeling well lately.|ইদানীং আমার ভালো লাগছে না।|She has not been working this week.|তিনি এই সপ্তাহে কাজ করছেন না।
68-3|Have you been waiting long?|আপনি কি অনেকক্ষণ ধরে অপেক্ষা করছেন?|Has she been studying since morning?|তিনি কি সকাল থেকে পড়ছেন?
68-4|How long have you been working?|আপনি কতক্ষণ ধরে কাজ করছেন?|How long has she been studying?|তিনি কতক্ষণ ধরে পড়ছেন?
69-1|He had been working before we arrived.|আমরা পৌঁছানোর আগে তিনি কাজ করছিলেন।|They had been travelling for hours before they stopped.|থামার আগে তাঁরা ঘণ্টার পর ঘণ্টা ভ্রমণ করছিলেন।
69-2|She had not been sleeping well before the trip.|ভ্রমণের আগে তাঁর ভালো ঘুম হচ্ছিল না।|They had not been waiting long when the bus arrived.|বাস আসার আগে তাঁরা বেশিক্ষণ অপেক্ষা করছিলেন না।
69-3|Had he been working long before you arrived?|আপনি পৌঁছানোর আগে কি তিনি অনেকক্ষণ কাজ করছিলেন?|Had they been waiting before the shop opened?|দোকান খোলার আগে কি তাঁরা অপেক্ষা করছিলেন?
69-4|How long had she been working before she left?|বের হওয়ার আগে তিনি কতক্ষণ ধরে কাজ করছিলেন?|How long had you been waiting before the bus came?|বাস আসার আগে আপনি কতক্ষণ অপেক্ষা করছিলেন?
70-1|I will have sent the email by noon.|দুপুরের মধ্যে আমি ইমেইল পাঠিয়ে ফেলব।|She will have finished by tomorrow.|আগামীকালের মধ্যে তিনি শেষ করে ফেলবেন।
70-2|We will not have arrived by six.|ছয়টার মধ্যে আমরা পৌঁছে যাব না।|She will not have finished by Monday.|সোমবারের মধ্যে তিনি শেষ করে ফেলতে পারবেন না।
70-3|Will you have finished by noon?|দুপুরের মধ্যে কি শেষ করে ফেলবেন?|Will they have arrived by Friday?|শুক্রবারের মধ্যে কি তাঁরা পৌঁছে যাবেন?
70-4|When will she have completed the report?|কখন নাগাদ তাঁর প্রতিবেদন শেষ হবে?|When will they have finished the repairs?|কখন নাগাদ তাঁদের মেরামত শেষ হবে?
71-1|The more you listen, the more you learn.|যত বেশি শুনবেন, তত বেশি শিখবেন।|The more we practise, the more fluent we become.|যত বেশি অনুশীলন করি, তত সাবলীল হই।
71-2|The less you sleep, the less energy you have.|যত কম ঘুমান, তত কম শক্তি থাকে।|The less we practise, the less we remember.|যত কম অনুশীলন করি, তত কম মনে থাকে।
71-3|The more you practise, the easier speaking becomes.|যত বেশি অনুশীলন করেন, তত সহজ হয় কথা বলা।|The more we learn, the easier the task becomes.|যত বেশি শিখি, কাজ তত সহজ হয়।
71-4|The sooner you call, the better.|যত তাড়াতাড়ি ফোন করবেন, তত ভালো।|The sooner we start, the better.|যত তাড়াতাড়ি শুরু করি, তত ভালো।
72-1|He is not only kind but also patient.|তিনি শুধু দয়ালু নন, ধৈর্যশীলও।|The room is not only clean but also quiet.|ঘরটি শুধু পরিষ্কার নয়, শান্তও।
72-2|He not only cooks but also cleans.|তিনি শুধু রান্না করেন না, পরিষ্কারও করেন।|She not only reads but also writes.|তিনি শুধু পড়েন না, লেখেনও।
72-3|We need not only money but also time.|আমাদের শুধু টাকা নয়, সময়ও দরকার।|She bought not only bread but also milk.|তিনি শুধু রুটি নয়, দুধও কিনেছেন।
72-4|Not only did she call, but she also sent a message.|তিনি শুধু ফোনই করেননি, বার্তাও পাঠিয়েছেন।|Not only did he read the report, but he also checked the figures.|তিনি শুধু প্রতিবেদন পড়েননি, হিসাবও যাচাই করেছেন।
73-1|You can either walk or take the bus.|আপনি হয় হাঁটতে পারেন, নয়তো বাস নিতে পারেন।|We can either wait or leave.|আমরা হয় অপেক্ষা করতে পারি, নয়তো চলে যেতে পারি।
73-2|She speaks neither French nor German.|তিনি ফরাসি বা জার্মান কোনোটিই বলেন না।|There is neither tea nor coffee.|চা বা কফি কোনোটিই নেই।
73-3|We need either a pen or a pencil.|আমাদের একটি কলম অথবা পেনসিল দরকার।|You can choose either tea or coffee.|আপনি চা অথবা কফি বেছে নিতে পারেন।
73-4|Either you call me or I call you.|হয় আপনি আমাকে ফোন করবেন, নয়তো আমি আপনাকে করব।|Either we start now or we lose time.|হয় আমরা এখন শুরু করি, নয়তো সময় নষ্ট হবে।

`;
export const supplementalExamples = Object.fromEntries(blocks.trim().split('\n').map(line=>{const [id,a,b,c,d]=line.split('|');return ['supp-'+id,[{example:a,translationBn:b},{example:c,translationBn:d}]]}));
