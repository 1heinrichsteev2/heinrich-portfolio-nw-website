import React from 'react';
import CircularVideoCarousel from '../components/CircularVideoCarousel';

const AI_VIDEO_EDITS = [
  ['a2-gwr-video-mvp.mp4', 'A2 GWR Video MVP'],
  ['a3-gwr-video-mvp.mp4', 'A3 GWR Video MVP'],
  ['designs.mp4', 'Designs'],
  ['inkriot-logo-animation.mp4', 'Inkriot Logo Animation'],
  ['jenisho-kalpak.mp4', 'Jenisho Kalpak'],
  ['jenisho-kalpak-2.mp4', 'Jenisho Kalpak - 2'],
  ['jesheer.mp4', 'Jesheer'],
  ['jku.mp4', 'JKU'],
  ['motion-poster.mp4', 'Motion Poster'],
  ['new-year-launch-final.mp4', 'New Year Launch Final'],
  ['penguin.mp4', 'Penguin'],
  ['postyer-motion.mp4', 'Postyer Motion'],
  ['spdy.mp4', 'SPDY'],
  ['watermark-removed-vc.mp4', 'Watermark Removed VC'],
  ['welcome.mp4', 'Welcome'],
].map(([file, title]) => ({
  file,
  title,
  src: `/videos/ai-edits/${file}`,
}));

export default function VideoEdits() {
  return (
    <section className="section video-edits" id="video-edits">
      <div className="wrap">
        <header className="video-edits__head">
          <span className="eyebrow">Video Edits</span>
          <h2 className="display display--l">Moving work, sorted by craft.</h2>
        </header>

        <div className="video-edits__regular">
          <div className="video-edits__label-row">
            <h3>Video Edits</h3>
            <span>Regular edits</span>
          </div>
          <p className="video-edits__coming">More edits coming soon</p>
        </div>

        <div className="video-edits__ai">
          <div className="video-edits__label-row">
            <h3>AI Video Edits</h3>
            <span>{AI_VIDEO_EDITS.length} clips</span>
          </div>
          <CircularVideoCarousel items={AI_VIDEO_EDITS} />
        </div>
      </div>
    </section>
  );
}
