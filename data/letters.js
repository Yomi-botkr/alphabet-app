/* =========================================================
   알파벳 데이터
   - words: 예시 단어 3개 (word = 그림 파일 이름에 쓰는 단어, show = 화면 표시, say = 음성으로 읽을 말)
   - confusables / confusablesUpper: 퀴즈·짝 찾기에서 먼저 쓰는 헷갈리는 오답 후보
   - names: 글자 이름을 소리로 읽을 때 쓰는 철자
   - soundPos: "start" = 첫소리, "end" = 끝소리 (X만 해당)
   ========================================================= */
(function () {
  const raw = [
    ["A", ["apple", "ant", "alligator"], "oed", "HVR"],
    ["B", ["bear", "ball", "banana"], "dpq", "DPR"],
    ["C", ["cat", "cup", "car"], "oea", "OGQ"],
    ["D", ["dog", "duck", "door"], "bpq", "BOP"],
    ["E", ["egg", "elephant", "envelope"], "aco", "FBL"],
    ["F", ["fish", "fan", "fork"], "tlk", "EPT"],
    ["G", ["goat", "gift", "gorilla"], "qpy", "COQ"],
    ["H", ["hat", "horse", "house"], "nbk", "NAK"],
    ["I", ["igloo", "ink", "iguana"], "ljt", "LTJ"],
    ["J", ["juice", "jam", "jellyfish"], "igy", "ILU"],
    ["K", ["kite", "key", "kangaroo"], "hxb", "XRH"],
    ["L", ["lion", "leaf", "lemon"], "itj", "ITJ"],
    ["M", ["moon", "monkey", "milk"], "nwh", "NWH"],
    ["N", ["nest", "nose", "net"], "mhu", "MHZ"],
    ["O", ["octopus", "otter", "olive"], "ace", "QCD"],
    ["P", ["pig", "pen", "pizza"], "qbd", "RBF"],
    ["Q", ["queen", "quilt", "question"], "pgd", "OGP"],
    ["R", ["rabbit", "robot", "ring"], "nvh", "PBK"],
    ["S", ["sun", "sock", "sandwich"], "zce", "ZCG"],
    ["T", ["tiger", "tomato", "turtle"], "fli", "FIL"],
    ["U", ["umbrella", "up", "under"], "nvw", "VNJ"],
    ["V", ["van", "violin", "vest"], "uwy", "UWY"],
    ["W", ["watch", "window", "worm"], "mvu", "MVN"],
    ["X", ["box", "fox", "six"], "kyz", "KYZ"],
    ["Y", ["yoyo", "yak", "yarn"], "vgj", "VXT"],
    ["Z", ["zebra", "zoo", "zipper"], "sxn", "SNX"]
  ];

  // 글자 이름을 음성으로 읽을 때 쓰는 철자
  //   대문자 "A"를 그대로 보내면 기기에 따라 "capital A(캐피털 에이)"로 읽기 때문에 철자로 보냅니다.
  //   어떤 글자 발음이 어색하면 여기 철자만 고치면 됩니다.
  const names = {
    A: "eigh", B: "bee", C: "see", D: "dee", E: "ee", F: "ef", G: "gee",
    H: "aitch", I: "eye", J: "jay", K: "kay", L: "el", M: "em", N: "en",
    O: "oh", P: "pee", Q: "cue", R: "are", S: "ess", T: "tee", U: "you",
    V: "vee", W: "double you", X: "ex", Y: "why", Z: "zee"
  };

  // 화면 표시·발음이 파일 이름과 다른 단어
  const special = {
    yoyo: { show: "yo-yo", say: "yo-yo" }
  };

  window.LETTERS = raw.map(function (r) {
    const upper = r[0];
    const lower = upper.toLowerCase();
    return {
      letter: upper,
      upper: upper,
      lower: lower,
      name: names[upper],
      soundPos: upper === "X" ? "end" : "start",
      words: r[1].map(function (w) {
        const sp = special[w] || {};
        return {
          word: w,
          show: sp.show || w,
          say: sp.say || w,
          image: "images/" + lower + "_" + w + ".png"
        };
      }),
      confusables: r[2].split(""),
      confusablesUpper: r[3].split("")
    };
  });
})();
