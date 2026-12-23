/* Glowing vials: six research fields under a UV lamp. Needs an element with id "uv" that holds .uv-rack, .uv-lamp and .uv-say */
{
  const F = [
    ['ai-design', 'AI-guided design', 'Teach a computer to predict', '#19c6b4', '#0c6d68'],
    ['quantum', 'Quantum simulation', 'See where electrons live', '#35d163', '#14713a'],
    ['discovery', 'Data-driven discovery', 'Search thousands of molecules', '#f2dc2e', '#8f7a08'],
    ['vibrations', 'Molecular vibrations', 'Watch molecules shake', '#ff9a2b', '#8f4a0a'],
    ['triplets', 'Triplets and afterglow', 'Paint with stored light', '#ff4336', '#8a1712'],
    ['oled', 'Next-generation OLEDs', 'Build a better display', '#4d8dff', '#1c3f94']
  ];
  const root = document.getElementById('uv'), list = root.querySelector('.uv-rack'), lamp = root.querySelector('.uv-lamp'), say = root.querySelector('.uv-say'), base = root.dataset.base || '';
  list.innerHTML = F.map(([id, name, line, c, d], i) => `<li class="${id === 'triplets' ? 'slow' : ''}"><a href="${base}${id}.html"><svg viewBox="0 0 120 190" aria-hidden="true"><defs>
<linearGradient id="vb${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${d}" stop-opacity=".62"/></linearGradient>
<linearGradient id="vl${i}" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".3" stop-color="${c}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<radialGradient id="vg${i}"><stop stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
<ellipse class="glow" cx="60" cy="122" rx="100" ry="98" fill="url(#vg${i})"/><ellipse class="glow" cx="60" cy="181" rx="62" ry="9" fill="${c}" fill-opacity=".45"/>
<path d="M30 84h60v78q0 14-14 14H44q-14 0-14-14z" fill="url(#vb${i})"/><path class="glow" d="M30 84h60v78q0 14-14 14H44q-14 0-14-14z" fill="url(#vl${i})"/><ellipse cx="60" cy="84" rx="30" ry="6" fill="${c}" fill-opacity=".45"/><ellipse class="glow" cx="60" cy="84" rx="30" ry="6" fill="#fff" fill-opacity=".75"/>
<path d="M42 34v10q0 6-6 10-8 5-8 15v93q0 16 16 16h32q16 0 16-16V69q0-10-8-15-6-4-6-10V34" fill="#fff" fill-opacity=".06" stroke="#e9e2f8" stroke-opacity=".75" stroke-width="2.5"/><path d="M36 74v84" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
<rect x="36" y="10" width="48" height="26" rx="4" fill="#ddd6ea"/><path d="M70 10h10q4 0 4 4v18q0 4-4 4H70z" fill="#a99fc0"/><path d="M44 14v18M52 14v18M60 14v18" stroke="#b9aecf" stroke-width="2"/></svg><b>${name}</b><small>${line}</small></a></li>`).join('');
  const set = on => { root.classList.toggle('lit', on); lamp.setAttribute('aria-pressed', on);
    say.textContent = on ? 'Each vial takes in invisible ultraviolet light and gives it back as colour. Switch the lamp off and watch the red one.' : 'Five vials went dark at once. The red one keeps glowing because its energy is parked in a slow "triplet" state. That is afterglow, one of our specialities.'; };
  lamp.onclick = () => set(!root.classList.contains('lit')); set(true);
}
