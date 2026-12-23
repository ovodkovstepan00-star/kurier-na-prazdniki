(() => {
  // The first choice for each section is used on the live page.
  const styles = {
    services: {route:'Маршрут'},
    benefits: {scarf:'Зимний шарф', lift:'Канатная дорога', festive:'Лента'},
    calculator: {coins:'Монеты', receipt:'Чек', festive:'Лента'},
    bonus: {gifts:'Подарки', coupon:'Купон', festive:'Лента'},
    start: {snow:'Снежный городок'}
  };
  const params = new URLSearchParams(location.search);
  document.documentElement.dataset.design = 'mixed';
  const sections = Array.from(document.querySelectorAll('main > section'), section => {
    const original = section.querySelector('h2');
    const title = document.createElement('h2');
    title.className = 'chapter-title';
    title.id = original.id;
    const words = document.createElement('span');
    const label = original.getAttribute('aria-label') || original.textContent.trim();
    const split = label.indexOf(' ');
    const first = document.createElement('b');
    first.textContent = label.slice(0, split);
    const accent = document.createElement('em');
    accent.textContent = label.slice(split + 1);
    words.append(first, ' ', accent);
    title.append(words);
    if (section.id === 'benefits') {
      const scarf = document.querySelector('#scarf-template').content.cloneNode(true);
      scarf.querySelector('textPath').textContent = label;
      title.setAttribute('aria-label', label);
      title.append(scarf);
    }
    if (!section.querySelector('.chapter-edge')) {
      const edge = document.createElement('div');
      edge.className = 'chapter-edge';
      edge.setAttribute('aria-hidden', 'true');
      edge.append(document.createElement('span'));
      section.prepend(edge);
    }
    original.replaceWith(title);
    const options = styles[section.id];
    const requested = params.get(section.id);
    section.dataset.look = Object.hasOwn(options, requested) ? requested : Object.keys(options)[0];
    return {section, options};
  });

  // The border, snowflakes and background all follow the same parabola.
  const benefits = document.getElementById('benefits');
  const band = benefits.querySelector('.chapter-edge');
  const scarfObserver = new ResizeObserver(([entry]) => {
    const {width:w, height:h} = entry.contentRect;
    if (!w || !h || benefits.dataset.look !== 'scarf') return;
    const rise = parseFloat(getComputedStyle(benefits).marginTop) * -1;
    const y = x => rise * (2*x/w - 1)**2;
    const outline = Array.from({length:65}, (_,i) => i*100/64+'% '+y(w*i/64)+'px');
    benefits.style.setProperty('--arch', 'polygon('+outline.join(',')+',100% 100%,0 100%)');
    const unit = h/64;
    const count = Math.ceil(w/h/2);
    const motifs = [];
    const zig = [];
    for (let i=-count; i<=count; i++) {
      const x = w/2 + i*h;
      for (let k=0; k<16; k++) {
        const px = x + k*h/16;
        zig.push(px+','+(y(px)+(k%2?12:8)*unit));
      }
      for (const [name,px] of [['snow',x],['diamond',x+h/2]]) {
        const angle = Math.atan(4*rise*(2*px/w-1)/w)*180/Math.PI;
        motifs.push(`<use href="#scarf-${name}" transform="translate(${px} ${y(px)+h/2}) rotate(${angle}) scale(${unit})"/>`);
      }
    }
    band.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">
      <defs>
        <path id="scarf-twig" d="M0 -15V15M-5 -11L0 -6L5 -11M-5 11L0 6L5 11"/>
        <g id="scarf-snow"><use href="#scarf-twig"/><use href="#scarf-twig" transform="rotate(60)"/><use href="#scarf-twig" transform="rotate(120)"/></g>
        <path id="scarf-diamond" d="M0 -5L5 0L0 5L-5 0Z"/>
        <clipPath id="scarf-bounds"><rect width="${w}" height="${h+rise}"/></clipPath>
      </defs>
      <path fill="#b51820" d="M0 ${rise} Q${w/2} ${-rise} ${w} ${rise} v${h} Q${w/2} ${h-rise} 0 ${h+rise}Z"/>
      <g clip-path="url(#scarf-bounds)" stroke="#ffedcd" stroke-width="${3*unit}" stroke-linejoin="round" stroke-linecap="round" fill="none">
        <polyline id="scarf-trim" points="${zig.join(' ')}"/>
        <use href="#scarf-trim" y="${44*unit}"/>
        <g stroke-width="3">${motifs.join('')}</g>
      </g>
    </svg>`;
  });
  scarfObserver.observe(band);

  const rider = document.querySelector('.route-courier');
  const uniforms = Array.from(rider.querySelector('.courier-uniforms').children);
  const road = document.querySelector('.route-road');
  const curve = road.querySelector('#road-curve');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motion = [], paused = false;

  function fitRide() {
    const {width, height} = road.getBoundingClientRect();
    if (!width || !height) return;
    const scaleX = width / road.viewBox.baseVal.width;
    const scaleY = height / road.viewBox.baseVal.height;
    const scale = parseFloat(getComputedStyle(rider).width) / 1254;
    const speed = reduced.matches ? 64 : 128;
    const length = curve.getTotalLength();
    // Sample the painted road under both axles, extending past the viewport
    // far enough for the entire bicycle to disappear before wrapping.
    const halfBase = (1060 - 214) * scale / 2 / scaleX;
    const overshoot = Math.max(0, 800 * scale / scaleX - 50);
    function point(s) {
      const clamped = Math.max(0, Math.min(length, s));
      const p = curve.getPointAtLength(clamped);
      return {x:(p.x + s - clamped) * scaleX, y:p.y * scaleY};
    }
    const frames = [];
    const steps = Math.ceil(width / 5);
    let distance = 0, last;
    for (let i = 0; i <= steps; i++) {
      const s = (length + 2 * overshoot) * i / steps - overshoot;
      const rear = point(s - halfBase), front = point(s + halfBase);
      const x = (rear.x + front.x) / 2, y = (rear.y + front.y) / 2 + 3;
      const angle = Math.atan2(front.y - rear.y, front.x - rear.x);
      if (last) distance += Math.hypot(x - last.x, y - last.y);
      last = {x, y};
      frames.push({offset:distance, transform:`translate(-50.8%, -100%) translate(${x}px, ${y}px) rotate(${angle}rad)`});
    }
    // Use the distance travelled, so the speed is constant even on slopes.
    frames.forEach(frame => frame.offset /= distance);
    const timing = motion[0]?.effect.getComputedTiming();
    const progress = timing ? timing.currentIteration % uniforms.length + timing.progress : .18;
    motion.forEach(animation => animation.cancel());
    const duration = distance / speed * 1000;
    const ride = rider.animate(frames, {duration, iterations:Infinity});
    const revolution = Math.PI * 348 * scale / speed * 1000;
    const wheels = Array.from(rider.querySelectorAll('.rolling-wheel'), wheel =>
      wheel.animate({transform:['rotate(0turn)', 'rotate(1turn)']}, {duration:revolution, iterations:Infinity}));
    // Change the visible uniform only while the whole bike is offscreen.
    const rotation = uniforms.map((uniform, index) => {
      const opacity = uniforms.map((_, i) => Number(i === index));
      return uniform.animate({opacity:[...opacity, opacity[0]]}, {
        duration:duration * uniforms.length, easing:`steps(${uniforms.length}, end)`, iterations:Infinity
      });
    });
    motion = [ride, ...wheels, ...rotation];
    motion.forEach(animation => {
      animation.currentTime = progress * duration;
      if (paused) animation.pause();
    });
  }
  const resizeRide = new ResizeObserver(fitRide);
  resizeRide.observe(road);
  resizeRide.observe(rider);
  reduced.addEventListener('change', fitRide);
  rider.addEventListener('click', () => {
    paused = !paused;
    motion.forEach(animation => paused ? animation.pause() : animation.play());
    rider.title = paused ? 'Продолжить движение курьера' : 'Приостановить движение курьера';
    rider.setAttribute('aria-label', rider.title);
  });

  // Only the separate comparison page controls the preview.
  if (window.parent === window || !params.has('preview')) return;
  const select = id => sections.find(item => item.section.id === id);
  const offset = () => Math.min(innerHeight * .24, innerWidth < 760 ? 124 : 172);
  function show(item) {
    if (item) window.scrollBy({top:item.section.getBoundingClientRect().top - offset(), behavior:'instant'});
  }
  function nearest() {
    const distance = item => Math.abs(item.section.getBoundingClientRect().top - offset());
    return sections.reduce((a,b) => distance(a) < distance(b) ? a : b);
  }
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.type !== 'chapter-preview') return;
    const item = select(event.data.section);
    if (!item) return;
    if (Object.hasOwn(item.options, event.data.design)) item.section.dataset.look = event.data.design;
    show(item);
    report(item);
  });
  let last;
  const report = ({section, options}) => {
    const id = section.id, design = section.dataset.look;
    if (id === last) return;
    parent.postMessage({type:'chapter-position', id, design, options}, '*');
    last = id;
  };
  window.addEventListener('DOMContentLoaded', () => {
    const first = select(params.get('section')) || sections[1];
    show(first);
    report(first);
    window.addEventListener('scroll', () => report(nearest()), {passive:true});
  });
})();
