export const wordLists = {
  english: "the of and a to in is you that it he was for on are as with his they I at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part",
  english1000: "quiet lantern river meadow whisper drift steady morning pencil curious window sunlight wander gentle horizon shape notice rhythm breathe motion warm silver wonder button little compass open feather promise trail calm create follow patient blue orange garden thought balance soft bright paper stone thread cloud forest voice moment honest perhaps simple collect listen pause focus draw imagine practice trust energy pocket shelter root story smooth easy brave enough again around begin arrive across almost answer become between center change choice common complete consider continue courage craft discover distance everyday explore familiar favorite fresh grow happen heart idea journey keep knowledge learn light meaning memory music natural observe opportunity outside pattern peace picture possibility prepare present question ready reason remember return season secret share short silence space speak spirit spring stay still strength success support surface surprise taste together travel truth understand useful usually value visit wait whole wisdom within without youth",
  bangla: "আমি তুমি সে আমরা তারা এই সেই যা যে কি কেন কেমন কোথায় কখন এখন আজ কাল সময় দিন রাত সকাল সন্ধ্যা দুপুর মানুষ বন্ধু পরিবার মা বাবা ভাই বোন শিশু ছেলে মেয়ে ঘর বাড়ি পথ রাস্তা শহর গ্রাম দেশ পৃথিবী আকাশ বাতাস পানি নদী সাগর পাহাড় গাছ পাতা ফুল ফল পাখি মাছ আলো অন্ধকার সূর্য চাঁদ তারা মেঘ বৃষ্টি রোদ শীত গরম মাটি আগুন বই কাগজ কলম লেখা পড়া ভাষা শব্দ গল্প গান ছবি কাজ খেলা খাবার ভাত ডাল দুধ চা বাজার দোকান স্কুল কলেজ শিক্ষক ছাত্র শিক্ষা জ্ঞান প্রশ্ন উত্তর কথা হাসি মন ভালো সুন্দর ছোট বড় নতুন পুরনো সহজ কঠিন দ্রুত ধীরে শান্ত শক্তি স্বপ্ন আশা ভালোবাসা সুখ আনন্দ দুঃখ সাহস চেষ্টা সফল সকালবেলা বিকেল রাতের আজকে কালকে এখানে সেখানে সামনে পেছনে উপরে নিচে কাছে দূরে ভিতরে বাইরে পাশে সাথে জন্য থেকে পর্যন্ত যদি তবে আর কিন্তু অথবা কারণ তাই এবং খুব বেশি কম সব কিছু কেউ কোথাও মানুষজন দেশীয় বাংলা ইংরেজি নাম রং লাল নীল সবুজ সাদা কালো হলুদ গোলাপি বেগুনি বাদামি মিষ্টি লবণ ঝাল নরম শক্ত পরিষ্কার নীরব হাসিখুশি দ্রুততা চলা থামা বসা দাঁড়ানো দেখা শোনা বলা জানা শেখা ভাবা গোনা আঁকা রান্না ঘুম খোলা বন্ধ শুরু শেষ আবার মাঝে মাঝে প্রতিদিন এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ প্রথম দ্বিতীয় আগে পরে মাঝখানে সামনে পিছনে আজকাল সবসময় কখনো অবশ্যই সম্ভব দরকার যথেষ্ট সুন্দরভাবে ধন্যবাদ স্বাগতম নমস্কার সালাম ভালো থেকো দেখা হবে নতুন দিন নতুন পথ চলতে থাকো মনোযোগ অনুশীলন অভ্যাস নিয়ম যত্ন সময়মতো প্রস্তুত পরিবর্তন পছন্দ আনন্দের স্মৃতি বন্ধুত্ব প্রকৃতি পরিবেশ"
};

export const quotes = [
  "Small steps still move you forward.",
  "Find a steady rhythm and let the noise fade.",
  "The quiet mind notices more along the way.",
  "Make room for curiosity, then follow it.",
  "A little patience can change the whole journey.",
  "What you practice becomes part of your path.",
  "Good things grow when you give them time.",
  "Begin where you are, and keep moving."
];

export function makeWords(count: number, options: { punctuation?: boolean; numbers?: boolean; capitalization?: boolean; list?: keyof typeof wordLists } = {}) {
  const source = wordLists[options.list ?? "english"].split(" ");
  const words = Array.from({ length: count }, () => {
    let word = source[Math.floor(Math.random() * source.length)];
    if (options.capitalization && Math.random() > 0.78) word = word[0].toUpperCase() + word.slice(1);
    if (options.numbers && Math.random() > 0.92) word += String(Math.floor(Math.random() * 99));
    if (options.punctuation && Math.random() > 0.84) word += [".", ",", "?", "!"][Math.floor(Math.random() * 4)];
    return word;
  });
  return words;
}
