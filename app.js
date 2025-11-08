// ======================= CAROUSEL SETTINGS ===========================
var radius = 240;
var autoRotate = true;
var rotateSpeed = -60;
var imgWidth = 120;
var imgHeight = 170;

var bgMusicURL = null;
var bgMusicControls = false;

// ======================= HEART PARTICLES SETTINGS ====================
var settings = {
  particles: {
    length: 500,
    duration: 2,
    velocity: 100,
    effect: -0.75,
    size: 30,
  },
};

// ======================= REQUESTANIMATIONFRAME POLYFILL ===============
(function () {
  var b = 0;
  var vendors = ["ms", "moz", "webkit", "o"];

  for (var i = 0; i < vendors.length && !window.requestAnimationFrame; i++) {
    window.requestAnimationFrame = window[vendors[i] + "RequestAnimationFrame"];
    window.cancelAnimationFrame =
      window[vendors[i] + "CancelAnimationFrame"] ||
      window[vendors[i] + "CancelRequestAnimationFrame"];
  }

  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = function (callback) {
      var now = Date.now();
      var next = Math.max(0, 16 - (now - b));
      var id = setTimeout(function () {
        callback(now + next);
      }, next);
      b = now + next;
      return id;
    };
  }

  if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = function (id) {
      clearTimeout(id);
    };
  }
})();

// =============================== POINT ================================
var Point = function (x, y) {
  this.x = x || 0;
  this.y = y || 0;
};

Point.prototype.clone = function () {
  return new Point(this.x, this.y);
};

Point.prototype.length = function (len) {
  if (len === undefined) return Math.sqrt(this.x * this.x + this.y * this.y);
  this.normalize();
  this.x *= len;
  this.y *= len;
  return this;
};

Point.prototype.normalize = function () {
  var len = this.length();
  this.x /= len;
  this.y /= len;
  return this;
};

// =============================== PARTICLE =============================
var Particle = function () {
  this.position = new Point();
  this.velocity = new Point();
  this.acceleration = new Point();
  this.age = 0;
};

Particle.prototype.initialize = function (x, y, dx, dy) {
  this.position.x = x;
  this.position.y = y;
  this.velocity.x = dx;
  this.velocity.y = dy;
  this.acceleration.x = dx * settings.particles.effect;
  this.acceleration.y = dy * settings.particles.effect;
  this.age = 0;
};

Particle.prototype.update = function (dt) {
  this.position.x += this.velocity.x * dt;
  this.position.y += this.velocity.y * dt;
  this.velocity.x += this.acceleration.x * dt;
  this.velocity.y += this.acceleration.y * dt;
  this.age += dt;
};

Particle.prototype.draw = function (ctx, image) {
  function ease(t) {
    return --t * t * t + 1;
  }

  var size = image.width * ease(this.age / settings.particles.duration);
  ctx.globalAlpha = 1 - this.age / settings.particles.duration;

  ctx.drawImage(
    image,
    this.position.x - size / 2,
    this.position.y - size / 2,
    size,
    size
  );
};

// ============================ PARTICLE POOL ===========================
var ParticlePool = function (length) {
  this.particles = new Array(length);
  for (var i = 0; i < length; i++) this.particles[i] = new Particle();

  this.firstActive = 0;
  this.firstFree = 0;
  this.duration = settings.particles.duration;
};

ParticlePool.prototype.add = function (x, y, dx, dy) {
  var p = this.particles[this.firstFree];
  p.initialize(x, y, dx, dy);

  this.firstFree++;
  if (this.firstFree === this.particles.length) this.firstFree = 0;

  if (this.firstActive === this.firstFree) {
    this.firstActive++;
    if (this.firstActive === this.particles.length) this.firstActive = 0;
  }
};

ParticlePool.prototype.update = function (dt) {
  var i;

  if (this.firstActive < this.firstFree) {
    for (i = this.firstActive; i < this.firstFree; i++)
      this.particles[i].update(dt);
  } else {
    for (i = this.firstActive; i < this.particles.length; i++)
      this.particles[i].update(dt);
    for (i = 0; i < this.firstFree; i++) this.particles[i].update(dt);
  }

  while (
    this.particles[this.firstActive].age >= this.duration &&
    this.firstActive !== this.firstFree
  ) {
    this.firstActive++;
    if (this.firstActive === this.particles.length) this.firstActive = 0;
  }
};

ParticlePool.prototype.draw = function (ctx, image) {
  var i;

  if (this.firstActive < this.firstFree) {
    for (i = this.firstActive; i < this.firstFree; i++)
      this.particles[i].draw(ctx, image);
  } else {
    for (i = this.firstActive; i < this.particles.length; i++)
      this.particles[i].draw(ctx, image);
    for (i = 0; i < this.firstFree; i++) this.particles[i].draw(ctx, image);
  }
};

// =========================== HEART ANIMATION ==========================
(function (canvas) {
  var ctx = canvas.getContext("2d");
  var particles = new ParticlePool(settings.particles.length);
  var particleRate =
    settings.particles.length / settings.particles.duration;
  var time;

  function pointOnHeart(t) {
    return new Point(
      160 * Math.pow(Math.sin(t), 3),
      130 * Math.cos(t) -
        50 * Math.cos(2 * t) -
        20 * Math.cos(3 * t) -
        10 * Math.cos(4 * t) +
        25
    );
  }

  var image = (function () {
    var dummy = document.createElement("canvas");
    var ctx2 = dummy.getContext("2d");

    dummy.width = settings.particles.size;
    dummy.height = settings.particles.size;

    function to(t) {
      var p = pointOnHeart(t);
      p.x = settings.particles.size / 2 + (p.x * settings.particles.size) / 350;
      p.y = settings.particles.size / 2 - (p.y * settings.particles.size) / 350;
      return p;
    }

    ctx2.beginPath();
    var t = -Math.PI;
    var p = to(t);
    ctx2.moveTo(p.x, p.y);

    while (t < Math.PI) {
      t += 0.01;
      p = to(t);
      ctx2.lineTo(p.x, p.y);
    }

    ctx2.closePath();
    ctx2.fillStyle = "#ea80b0";
    ctx2.fill();

    var img = new Image();
    img.src = dummy.toDataURL();
    return img;
  })();

  function render() {
    requestAnimationFrame(render);

    var newTime = Date.now() / 1000;
    var dt = newTime - (time || newTime);
    time = newTime;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var amount = particleRate * dt;
    for (var i = 0; i < amount; i++) {
      var pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random());
      var dir = pos.clone().length(settings.particles.velocity);
      particles.add(
        canvas.width / 2 + pos.x,
        canvas.height / 2 - pos.y,
        dir.x,
        -dir.y
      );
    }

    particles.update(dt);
    particles.draw(ctx, image);
  }

  function onResize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  }

  window.onresize = onResize;

  setTimeout(function () {
    onResize();
    render();
  }, 10);
})(document.getElementById("pinkboard"));

// =========================== CAROUSEL 3D ==============================
setTimeout(init, 1000);

var odrag = document.getElementById("drag-container");
var ospin = document.getElementById("spin-container");
var aImg = ospin.getElementsByTagName("img");
var aEle = [...aImg];

ospin.style.width = imgWidth + "px";
ospin.style.height = imgHeight + "px";

var ground = document.getElementById("ground");
ground.style.width = radius * 3 + "px";
ground.style.height = radius * 3 + "px";

function init(delayTime) {
  for (var i = 0; i < aEle.length; i++) {
    aEle[i].style.transform =
      "rotateY(" +
      i * (360 / aEle.length) +
      "deg) translateZ(" +
      radius +
      "px)";
    aEle[i].style.transition = "transform 1s";
    aEle[i].style.transitionDelay =
      delayTime || (aEle.length - i) / 4 + "s";
  }
}

function applyTranform(obj) {
  if (tY > 180) tY = 180;
  if (tY < 0) tY = 0;
  obj.style.transform = "rotateX(" + -tY + "deg) rotateY(" + tX + "deg)";
}

function playSpin(yes) {
  ospin.style.animationPlayState = yes ? "running" : "paused";
}

var sX, sY, nX, nY, desX = 0, desY = 0, tX = 0, tY = 10;

if (autoRotate) {
  ospin.style.animation = `${rotateSpeed > 0 ? "spin" : "spinRevert"} ${Math.abs(
    rotateSpeed
  )}s infinite linear`;
}

if (bgMusicURL) {
  document.getElementById("music-container").innerHTML += `
  <audio src="${bgMusicURL}" ${
    bgMusicControls ? "controls" : ""
  } autoplay loop></audio>`;
}

document.onpointerdown = function (e) {
  clearInterval(odrag.timer);
  var sX = e.clientX,
    sY = e.clientY;

  this.onpointermove = function (e) {
    var nX = e.clientX,
      nY = e.clientY;

    desX = nX - sX;
    desY = nY - sY;
    tX += desX * 0.1;
    tY += desY * 0.1;
    applyTranform(odrag);

    sX = nX;
    sY = nY;
  };

  this.onpointerup = function () {
    odrag.timer = setInterval(function () {
      desX *= 0.95;
      desY *= 0.95;
      tX += desX * 0.1;
      tY += desY * 0.1;
      applyTranform(odrag);
      playSpin(false);
      if (Math.abs(desX) < 0.5 && Math.abs(desY) < 0.5) {
        clearInterval(odrag.timer);
        playSpin(true);
      }
    }, 17);

    this.onpointermove = this.onpointerup = null;
  };

  return false;
};

document.onmousewheel = function (e) {
  var d = e.wheelDelta / 20 || -e.detail;
  radius += d;
  init(1);
};
