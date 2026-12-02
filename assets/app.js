(function () {
  var BASE = "/demo-mail-ub";
  var SESSION_KEY = "demomail.session";
  var SENT_KEY = "demomail.sent";
  var READ_KEY = "demomail.read";

  function path(p) { return BASE + p; }

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.email ? s : null;
    } catch (e) { return null; }
  }

  function setSession(email) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ email: email, since: new Date().toISOString() }));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function requireSession() {
    var s = getSession();
    if (s) return s;
    var here = window.location.pathname + window.location.search;
    window.location.replace(path("/login/?next=" + encodeURIComponent(here)));
    return null;
  }

  function getSent() {
    try { return JSON.parse(localStorage.getItem(SENT_KEY) || "[]"); } catch (e) { return []; }
  }

  function addSent(msg) {
    var list = getSent();
    list.unshift(msg);
    localStorage.setItem(SENT_KEY, JSON.stringify(list));
  }

  function getRead() {
    try { return JSON.parse(localStorage.getItem(READ_KEY) || "[]"); } catch (e) { return []; }
  }

  function markRead(id) {
    var list = getRead();
    if (list.indexOf(id) === -1) { list.push(id); localStorage.setItem(READ_KEY, JSON.stringify(list)); }
  }

  function fmtTime(d) {
    var h = d.getHours(), m = d.getMinutes();
    var ap = h >= 12 ? "pm" : "am";
    h = h % 12; if (h === 0) h = 12;
    return h + ":" + (m < 10 ? "0" + m : m) + " " + ap;
  }

  function fmtDateTime(d) {
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return months[d.getMonth()] + " " + d.getDate() + ", " + fmtTime(d);
  }

  function fnv(s) {
    var h = 0x811c9dc5;
    var bytes = unescape(encodeURIComponent(s));
    for (var i = 0; i < bytes.length; i++) {
      h ^= bytes.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    var hex = h.toString(16);
    while (hex.length < 8) hex = "0" + hex;
    return hex;
  }

  var ACCOUNT_CHECKS = ["0a7f4ea8", "e9dda01d"];

  function checkSignIn(email, password) {
    return ACCOUNT_CHECKS.indexOf(fnv(email + ":" + password + ":demo-mail")) !== -1;
  }

  function initials(email) {
    return (email || "?").charAt(0).toUpperCase();
  }

  function fillWho(session) {
    var who = document.querySelector("[data-who]");
    if (who && session) who.textContent = session.email;
    var av = document.querySelector("[data-avatar]");
    if (av && session) av.textContent = initials(session.email);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }

  var SAMPLE = [
    {
      id: "m1",
      from: "Priya Nair",
      fromAddr: "priya@northfieldsupply.test",
      subject: "Quote for 500 kraft mailer boxes",
      time: "9:42 am",
      preview: "Thanks for asking. Here is our quote for the 500 mailer boxes you need.",
      body: "Hi Alex,\n\nThanks for asking. Here is our quote for the 500 kraft mailer boxes in the medium size:\n\nUnit price: 1.20 each\nSetup: 40.00 one time\nDelivery: 3 to 5 working days after approval\nTotal: 640.00 before tax\n\nThe quote is valid for 14 days. Let me know if you would like a sample first.\n\nBest regards,\nPriya Nair\nNorthfield Supply"
    },
    {
      id: "m2",
      from: "Daniel Okafor",
      fromAddr: "daniel.okafor@example.test",
      subject: "Can I change the delivery address on order 1187?",
      time: "9:05 am",
      preview: "Hello, I placed order 1187 yesterday but I put my old address by mistake.",
      body: "Hello,\n\nI placed order 1187 yesterday but I put my old address by mistake. The new address is 14 Birch Lane, Unit 3. Is it still possible to change it before it ships?\n\nThank you,\nDaniel"
    },
    {
      id: "m3",
      from: "The Tuesday Brief",
      fromAddr: "hello@tuesdaybrief.test",
      subject: "Five small habits that keep a shop running smoothly",
      time: "7:30 am",
      preview: "This week: a short checklist for stock counts, a pricing idea, and a reader story.",
      body: "Good morning,\n\nThis week in the brief:\n\n1. A five minute stock count that catches most mistakes\n2. Why rounding prices to whole numbers can help small shops\n3. A reader story about moving from spreadsheets to a simple inventory tool\n4. Two questions to ask every supplier once a year\n5. A reminder to back up your customer list\n\nRead the full issue on our site. You can unsubscribe at any time from the link at the bottom.\n\nThe Tuesday Brief team"
    },
    {
      id: "m4",
      from: "Calendar",
      fromAddr: "calendar@demomail.test",
      subject: "Reminder: Supplier call with Priya, Thursday 2:00 pm",
      time: "Yesterday",
      preview: "You have a call scheduled on Thursday at 2:00 pm (30 minutes).",
      body: "You have a call scheduled:\n\nSupplier call with Priya\nThursday, 2:00 pm to 2:30 pm\nPhone call\n\nNotes: confirm box sizes and ask about the sample."
    },
    {
      id: "m5",
      from: "Mei Lin Tan",
      fromAddr: "meilin.tan@example.test",
      subject: "Thank you for the quick help",
      time: "Yesterday",
      preview: "Just a quick note to say thank you. The replacement arrived this morning.",
      body: "Hi Alex,\n\nJust a quick note to say thank you. The replacement arrived this morning and it is perfect. I will be recommending your shop to my friends.\n\nWarm regards,\nMei Lin"
    }
  ];

  // A second practice mailbox (a made-up catering kitchen). The hotel's reply appears in it
  // 10 minutes after a message to the hotel was sent from this mailbox.
  var NADIA = "nadia@rahmankitchen.test";
  var HOTEL = "daniel@harbourlanehotel.test";
  var SAMPLE_NADIA = [
    {
      id: "n1",
      from: "Daniel",
      fromAddr: HOTEL,
      subject: "Quote request: dinner for 120 guests on 14 December",
      time: "Mon",
      preview: "We are hosting a dinner for 120 guests on Monday 14 December and would love a quote.",
      body: "Hi Nadia,\n\nWe are hosting a dinner for 120 guests on Monday 14 December and would love a quote from Rahman Kitchen for a three course menu, with set up and service included.\n\nCould you send it by Wednesday 5 pm?\n\nBest regards,\nDaniel\nEvents manager, Harbour Lane Hotel"
    },
    {
      id: "n2",
      from: "Fresh Market Supplies",
      fromAddr: "orders@freshmarket.test",
      subject: "Your order for Thursday is confirmed",
      time: "Tue",
      preview: "Thank you. Your vegetables and herbs arrive Thursday at 6 am.",
      body: "Hello,\n\nThank you. Your vegetables and herbs arrive Thursday at 6 am.\n\nFresh Market Supplies"
    }
  ];

  function inboxFor(session) {
    if (!session || session.email !== NADIA) return SAMPLE;
    var list = SAMPLE_NADIA.slice();
    var sent = getSent().filter(function (m) {
      return m.from === NADIA && String(m.to || "").toLowerCase().indexOf(HOTEL) !== -1;
    });
    if (sent.length) {
      var at = new Date(new Date(sent[sent.length - 1].sentAt).getTime() + 10 * 60 * 1000);
      if (at.getTime() <= Date.now()) {
        list.unshift({
          id: "n0",
          from: "Daniel",
          fromAddr: HOTEL,
          subject: "Re: " + (sent[sent.length - 1].subject || "Your quote"),
          time: fmtTime(at),
          preview: "Thank you, Nadia. We are happy to confirm Rahman Kitchen for 120 guests on the 14th.",
          body: "Hi Nadia,\n\nThank you for the quick quote. We are happy to confirm Rahman Kitchen for our dinner for 120 guests on Monday 14 December, with the three course menu at RM 58 a guest.\n\nI will send the final menu choices next week.\n\nBest regards,\nDaniel\nEvents manager, Harbour Lane Hotel"
        });
      }
    }
    return list;
  }

  window.DemoMail = {
    BASE: BASE,
    path: path,
    getSession: getSession,
    setSession: setSession,
    checkSignIn: checkSignIn,
    clearSession: clearSession,
    requireSession: requireSession,
    getSent: getSent,
    addSent: addSent,
    getRead: getRead,
    markRead: markRead,
    fmtTime: fmtTime,
    fmtDateTime: fmtDateTime,
    fillWho: fillWho,
    escapeHtml: escapeHtml,
    SAMPLE: inboxFor(getSession())
  };
})();
