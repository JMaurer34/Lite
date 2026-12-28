import { LiquidMetal, liquidMetalPresets } from '@paper-design/shaders-react';

interface GhostOrbProps {
  speed: number;
  colorBack?: string;
}

export default function GhostOrb({ speed, colorBack = '#070710' }: GhostOrbProps) {
  return (
    <div className="gi-orb">
      <LiquidMetal
        {...liquidMetalPresets[0]}
        shape="circle"
        scale={1}
        colorBack={colorBack}
        speed={speed}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
