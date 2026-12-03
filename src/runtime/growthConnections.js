// Read projections refresh after mutations; editors and export snapshots stay intact.
let growthRecordRefreshFrame=0;
window.addEventListener('youth-island:domain-event',()=>{
  if(growthRecordRefreshFrame)return;
  growthRecordRefreshFrame=requestAnimationFrame(()=>{
    growthRecordRefreshFrame=0;
    const hall=document.getElementById('portfolio-hall');
    if(hall?.getClientRects().length)renderPortfolioResults();
  });
});
