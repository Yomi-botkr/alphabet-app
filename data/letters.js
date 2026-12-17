/* =========================================================
   알파벳 데이터
   - words: 예시 단어 3개 (word = 그림 파일 이름에 쓰는 단어, show = 화면 표시, say = 음성으로 읽을 말)
   - confusables / confusablesUpper: 퀴즈·짝 찾기에서 먼저 쓰는 헷갈리는 오답 후보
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
