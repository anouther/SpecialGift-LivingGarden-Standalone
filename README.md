# Special Gift — Living Garden

1. Extract the ZIP.
2. Open `index.html` in Chrome, Edge, Safari or Firefox. No setup or internet connection is required.
3. Click **Open your gift**. Music begins on the click. Wait a few seconds for the flowers to bloom; touch the garden to send a visible gust through the stems and petals. Use the top-right controls to pause/resume music, pause/enable the flower movement (wind icon ≋), or replay the blooming animation. **Read my letter** opens the original message.
4. To host, upload all files in this folder (including CSS, JS, images, and MP3) to a static host such as GitHub Pages. Use `index.html` as the entry point; `flower.html` redirects there for compatibility.

The original supplied `anchor.mp3` is unchanged. Its loudness envelope (`js/envelope.js`) controls subtle lighting changes; this is amplitude-reactive rather than exact beat matching. The soundtrack's volume fades in. A separate original magical shimmer effect (`bloom.mp3`) plays on opening and replay when sound is enabled; no new song is added. The previously supplied message is preserved in the letter. Eight flowers across seven distinct botanical models: rose, sunflower, lily, two tulips, lavender, hydrangea, and daisy. Each flower has independent flexing petals, nodding head, bent stem, and moving leaves. A touch gust passes through the flowers. The illustration and animation are all local Canvas/CSS/JS, no external libraries or fonts.

To personalize: edit the greeting and letter in `index.html`; palette and musical response live in `js/garden.js`. If you replace the audio, the existing envelope will no longer correspond to it (you may remove the envelope script to disable audio reactivity). A reduced-motion preference renders flowers already bloomed and disables moving decorative effects. The wind button can explicitly enable animation.
