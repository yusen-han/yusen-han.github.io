(function () {
  var inbox = "you@example.com";
  var form = document.getElementById("note");
  if (!form) return;
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var name = String(data.get("name") || "").trim();
    var email = String(data.get("email") || "").trim();
    var message = String(data.get("message") || "").trim();
    var subject = encodeURIComponent("Note from " + name);
    var body = encodeURIComponent(message + "\n\nFrom: " + name + " <" + email + ">");
    window.location.href = "mailto:" + inbox + "?subject=" + subject + "&body=" + body;
  });
})();
