/* p_tail: 啟動。主循環只開一個。 */
(function boot() {
  const ok = init3D();
  if (ok) bindBench(document.getElementById('cv')); else document.body.classList.add('no3d');
  showTitle();
  if (!ok) document.getElementById('title').insertAdjacentHTML('beforeend', '<p class="no3dmsg glass">呢個瀏覽器開唔到 3D（WebGL 或者 three.js 載入失敗）。經營部分同沙盒照用得，落手做用唔到。</p>');
  startLoop();
})();
