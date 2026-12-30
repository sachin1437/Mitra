import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "@google/model-viewer";

(function () {
    "use strict";
    var mv = document.getElementById("mitra-model");
    var loading = document.getElementById("loading");
    var notSupported = document.getElementById("not-supported");

    mv.addEventListener("load", function () {
        loading.classList.add("hide");
    });
    mv.addEventListener("error", function () {
        loading.classList.add("hide");
        notSupported.classList.add("show");
    });

    // Without AR you can still turn Mitra around, so say that instead of covering it.
    setTimeout(function () {
        if (!mv.canActivateAR) {
            document.getElementById("hint").textContent =
                "Drag to turn Mitra around. To see it in your room, open this page in Chrome on Android or Safari on iPhone.";
        }
    }, 2500);
})();
