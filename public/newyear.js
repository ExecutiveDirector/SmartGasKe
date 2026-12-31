(function () {
  var start = new Date('2027-01-01T00:00:00+03:00').getTime();
  // Shows until the end of 1 January, stays closed once dismissed, and never covers a payment page.
  var seen = false;
  try { seen = sessionStorage.getItem('ny2027') === '1'; } catch (e) {}
  if (seen || Date.now() > start + 864e5 || /checkout|payment|pesapal|cart/i.test(location.pathname) || document.getElementById('ny2027')) return;

  function run() {
    var box = document.createElement('div');
    box.id = 'ny2027';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b1030';
    var c = document.createElement('canvas');
    c.style.cssText = 'width:100%;height:100%;display:block';
    var btn = document.createElement('button');
    btn.textContent = 'Close';
    btn.style.cssText = 'position:absolute;top:16px;right:16px;padding:8px 18px;border:0;border-radius:20px;background:#fff;color:#0b1030;cursor:pointer';
    box.appendChild(c);
    box.appendChild(btn);
    document.body.appendChild(box);

    var x = c.getContext('2d'), W, H, t = 0, rockets = [], parts = [], alive = true;
    var cols = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#c77dff', '#ff9f1c'];
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function size() {
      var d = window.devicePixelRatio || 1;
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * d; c.height = H * d;
      x.setTransform(d, 0, 0, d, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    btn.onclick = function () {
      alive = false;
      try { sessionStorage.setItem('ny2027', '1'); } catch (e) {}
      window.removeEventListener('resize', size);
      box.remove();
    };

    function text(s, y, px, col) {
      x.fillStyle = col;
      x.font = '600 ' + Math.min(px, W / 9) + 'px sans-serif';
      x.textAlign = 'center';
      x.fillText(s, W / 2, y);
    }

    function draw() {
      if (!alive) return;
      t++;
      x.globalAlpha = 1;
      x.fillStyle = '#0b1030';
      x.fillRect(0, 0, W, H);
      var left = Math.ceil((start - Date.now()) / 1000);

      if (!still && t % (left <= 0 ? 14 : 45) === 1) {
        rockets.push({ x: W * (0.1 + Math.random() * 0.8), y: H, to: H * (0.1 + Math.random() * 0.35), c: cols[Math.random() * cols.length | 0] });
      }
      rockets = rockets.filter(function (r) {
        r.y -= H / 70;
        x.fillStyle = r.c;
        x.fillRect(r.x, r.y, 3, 12);
        if (r.y > r.to) return true;
        for (var i = 0; i < 70; i++) {
          var a = i / 70 * 6.283, v = i % 2 ? 4 : 2.4;
          parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: r.c });
        }
        return false;
      });
      parts = parts.filter(function (p) {
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.05;
        p.l -= 0.013;
        if (p.l <= 0) return false;
        x.globalAlpha = p.l;
        x.fillStyle = p.c;
        x.fillRect(p.x, p.y, 3, 3);
        return true;
      });
      x.globalAlpha = 1;

      if (left <= 0) {
        text('Happy New Year 2027', H * 0.5, 56, '#ffd166');
        text('From all of us at AquaGas', H * 0.5 + 60, 24, '#ffffff');
      } else {
        text('Crossing over to 2027 in', H * 0.42, 28, '#ffffff');
        text(Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2), H * 0.55, 96, '#ffd166');
      }
      requestAnimationFrame(draw);
    }
    draw();
    // Close by itself so nobody is kept from ordering.
    setTimeout(function () { if (alive) btn.onclick(); }, Math.max(0, start - Date.now()) + 20000);
  }

  if (document.body) run();
  else document.addEventListener('DOMContentLoaded', run);
})();
