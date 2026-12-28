'use client';

import { useId } from 'react';
import {
  BACKDROPS,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
  pickOption
} from './avatarTraits.js';

export default function CharacterAvatarSvg({ config = DEFAULT_AVATAR_CONFIG, className = '', shape = 'circle' }) {
  const uid = useId().replace(/:/g, '');
  const merged = { ...DEFAULT_AVATAR_CONFIG, ...config };
  const skin = pickOption(SKIN_TONES, merged.skin);
  const hairColor = pickOption(HAIR_COLORS, merged.hairColor);
  const outfitColor = pickOption(OUTFIT_COLORS, merged.outfitColor);
  const backdrop = pickOption(BACKDROPS, merged.backdrop);

  const isMasculine = merged.gender === 'masculine';
  const isFeminine = merged.gender === 'feminine';
  const headRadius = isMasculine ? 20 : 25;
  const bgId = `av-bg-${uid}`;
  const clipId = `av-clip-${uid}`;
  const skinGradId = `av-skin-${uid}`;
  const hairGradId = `av-hair-${uid}`;
  const outfitGradId = `av-outfit-${uid}`;
  const headShadowId = `av-head-sh-${uid}`;
  const bangShadowId = `av-bang-sh-${uid}`;
  const blushId = `av-blush-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Student 3D character avatar"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={backdrop.from} />
          <stop offset="100%" stopColor={backdrop.to} />
        </linearGradient>

        {/* 3D Clay Skin Radial Gradient */}
        <radialGradient id={skinGradId} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFF4EB" stopOpacity="0.35" />
          <stop offset="18%" stopColor={skin.fill} />
          <stop offset="82%" stopColor={skin.fill} />
          <stop offset="100%" stopColor={skin.shadow} />
        </radialGradient>

        {/* 3D Glossy Clay Hair Gradient */}
        <radialGradient id={hairGradId} cx="35%" cy="24%" r="72%">
          <stop offset="0%" stopColor={hairColor.highlight} />
          <stop offset="55%" stopColor={hairColor.fill} />
          <stop offset="100%" stopColor="#121110" stopOpacity="0.92" />
        </radialGradient>

        {/* 3D Sculpted Outfit Gradient */}
        <radialGradient id={outfitGradId} cx="40%" cy="20%" r="80%">
          <stop offset="0%" stopColor={outfitColor.accent} stopOpacity="0.9" />
          <stop offset="45%" stopColor={outfitColor.fill} />
          <stop offset="100%" stopColor="#141413" stopOpacity="0.95" />
        </radialGradient>

        {/* Soft Subsurface Cheek Blush */}
        <radialGradient id={blushId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(232, 108, 92, 0.42)" />
          <stop offset="100%" stopColor="rgba(232, 108, 92, 0)" />
        </radialGradient>

        <filter id={headShadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="2.6" floodColor="#000000" floodOpacity="0.28" />
        </filter>

        <filter id={bangShadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.2" stdDeviation="1.6" floodColor="#000000" floodOpacity="0.24" />
        </filter>

        <clipPath id={clipId}>
          {shape === 'square' ? <rect width="120" height="120" /> : <circle cx="60" cy="60" r="60" />}
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Ambient Studio Backdrop */}
        <rect width="120" height="120" fill={`url(#${bgId})`} />
        <circle cx="88" cy="24" r="36" fill="rgba(255,255,255,0.12)" />
        <circle cx="28" cy="98" r="28" fill="rgba(0,0,0,0.12)" />

        {/* Back Hair Layer (3D shaded) */}
        {merged.hair === 'waves' && (
          <path
            d="M26 58 C23 81, 25 99, 35 106 L85 106 C95 99, 97 81, 94 58 C91 29, 29 29, 26 58 Z"
            fill={`url(#${hairGradId})`}
          />
        )}
        {merged.hair === 'bob' && (
          <path
            d="M27 55 C25 75, 29 89, 40 93 L80 93 C91 89, 95 75, 93 55 C91 28, 29 28, 27 55 Z"
            fill={`url(#${hairGradId})`}
          />
        )}
        {merged.hair === 'curly' && (
          <g fill={`url(#${hairGradId})`}>
            <circle cx="31" cy="52" r="14" />
            <circle cx="89" cy="52" r="14" />
            <circle cx="29" cy="70" r="12" />
            <circle cx="91" cy="70" r="12" />
            <circle cx="40" cy="33" r="15" />
            <circle cx="60" cy="28" r="16" />
            <circle cx="80" cy="33" r="15" />
          </g>
        )}
        {merged.hair === 'bun' && (
          <circle cx="60" cy="21" r="14" fill={`url(#${hairGradId})`} />
        )}

        {/* 3D Sculpted Outfit & Shoulders */}
        <path
          d="M18 124 C21 96, 37 88, 60 88 C83 88, 99 96, 102 124 Z"
          fill={`url(#${outfitGradId})`}
        />
        {merged.outfit === 'hoodie' && (
          <>
            <path
              d="M36 91 Q60 107 84 91"
              fill="none"
              stroke={outfitColor.accent}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M38 92 Q60 105 82 92"
              fill="none"
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line x1="52" y1="100" x2="52" y2="117" stroke="rgba(255,255,255,0.48)" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="68" y1="100" x2="68" y2="117" stroke="rgba(255,255,255,0.48)" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {merged.outfit === 'varsity' && (
          <>
            <path d="M44 90 L60 113 L76 90" fill="none" stroke={outfitColor.accent} strokeWidth="5" strokeLinejoin="round" />
            <line x1="60" y1="113" x2="60" y2="122" stroke="rgba(255,255,255,0.38)" strokeWidth="2.2" />
          </>
        )}
        {merged.outfit === 'crewneck' && (
          <path d="M45 90 Q60 101 75 90" fill="none" stroke={outfitColor.accent} strokeWidth="5" strokeLinecap="round" />
        )}
        {merged.outfit === 'collared' && (
          <>
            <polygon points="46,89 58,104 52,89" fill="#F1F0ED" />
            <polygon points="74,89 62,104 68,89" fill="#F1F0ED" />
          </>
        )}

        {/* Neck with Chin Shadow */}
        <rect x="52" y="75" width="16" height="20" rx="7" fill={skin.shadow} />

        {/* Ears */}
        <circle cx="34" cy="59" r="6.8" fill={skin.shadow} />
        <circle cx="86" cy="59" r="6.8" fill={skin.shadow} />
        <circle cx="34" cy="59" r="3.4" fill="rgba(0,0,0,0.12)" />
        <circle cx="86" cy="59" r="3.4" fill="rgba(0,0,0,0.12)" />

        {/* 3D Clay Head */}
        <rect
          x="35"
          y="31"
          width="50"
          height="54"
          rx={headRadius}
          fill={skin.fill}
          filter={`url(#${headShadowId})`}
        />
        <rect x="35" y="31" width="50" height="54" rx={headRadius} fill={`url(#${skinGradId})`} />

        {/* Stud Earrings */}
        {merged.accessory === 'studs' && (
          <g>
            <circle cx="33" cy="64" r="2.6" fill="#D9383A" />
            <circle cx="32.2" cy="63.2" r="0.8" fill="rgba(255,255,255,0.7)" />
            <circle cx="87" cy="64" r="2.6" fill="#D9383A" />
            <circle cx="86.2" cy="63.2" r="0.8" fill="rgba(255,255,255,0.7)" />
          </g>
        )}

        {/* Soft Subsurface Cheek Blush */}
        <ellipse cx="44" cy="63" rx="6.5" ry="4" fill={`url(#${blushId})`} />
        <ellipse cx="76" cy="63" rx="6.5" ry="4" fill={`url(#${blushId})`} />

        {/* Eyebrows */}
        {merged.expression === 'focused' ? (
          <g stroke="#241E1B" strokeWidth="2.5" strokeLinecap="round">
            <path d="M43 49 L52 51" />
            <path d="M77 49 L68 51" />
          </g>
        ) : (
          <g stroke="#241E1B" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M43 49 Q47.5 46 52 49" />
            <path d="M68 49 Q72.5 46 77 49" />
          </g>
        )}

        {/* Glossy 3D Eyes */}
        {merged.expression === 'wink' ? (
          <g>
            <ellipse cx="48" cy="56" rx="3.1" ry="3.7" fill="#171514" />
            <circle cx="49" cy="54.6" r="1.15" fill="#FFFFFF" />
            {isFeminine && (
              <path d="M44.5 53.5 Q42.5 52 42 50.5" fill="none" stroke="#171514" strokeWidth="1.5" strokeLinecap="round" />
            )}
            <path d="M68 56 Q72.5 52.5 77 56" fill="none" stroke="#171514" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ) : merged.expression === 'calm' ? (
          <g fill="none" stroke="#171514" strokeWidth="2.5" strokeLinecap="round">
            <path d="M44 56 Q48 59 52 56" />
            <path d="M68 56 Q72 59 76 56" />
          </g>
        ) : (
          <g>
            <ellipse cx="48" cy="56" rx="3.1" ry="3.7" fill="#171514" />
            <ellipse cx="72" cy="56" rx="3.1" ry="3.7" fill="#171514" />
            <circle cx="49" cy="54.6" r="1.15" fill="#FFFFFF" />
            <circle cx="73" cy="54.6" r="1.15" fill="#FFFFFF" />
            {isFeminine && (
              <g fill="none" stroke="#171514" strokeWidth="1.5" strokeLinecap="round">
                <path d="M44.5 53.5 Q42.5 52 42 50.5" />
                <path d="M75.5 53.5 Q77.5 52 78 50.5" />
              </g>
            )}
          </g>
        )}

        {/* Facial Hair Layer */}
        {merged.facialHair === 'stubble' && (
          <path
            d="M37 64 C37 78, 47 85, 60 85 C73 85, 83 78, 83 64 C78 72, 70 76, 60 76 C50 76, 42 72, 37 64 Z"
            fill={hairColor.fill}
            opacity="0.22"
          />
        )}
        {merged.facialHair === 'beard' && (
          <path
            d="M36 62 C36 79, 46 86, 60 86 C74 86, 84 79, 84 62 C80 70, 72 74, 60 74 C48 74, 40 70, 36 62 Z"
            fill={`url(#${hairGradId})`}
          />
        )}
        {merged.facialHair === 'mustache' && (
          <path
            d="M49 67 Q55 63.5 60 66.5 Q65 63.5 71 67 Q66 69.5 60 68 Q54 69.5 49 67 Z"
            fill={hairColor.fill}
          />
        )}

        {/* Sculpted Nose */}
        <ellipse cx="60" cy="61.5" rx="2.6" ry="2" fill={skin.shadow} opacity="0.55" />
        <ellipse cx="59.4" cy="60.8" rx="1.2" ry="0.8" fill="rgba(255,255,255,0.35)" />

        {/* Mouth */}
        {merged.expression === 'grin' && (
          <path d="M51 69 Q60 77 69 69 Z" fill="#FFFFFF" stroke="#2B1D19" strokeWidth="1.8" strokeLinejoin="round" />
        )}
        {merged.expression === 'focused' && (
          <path d="M54 71 Q60 72 66 70.5" fill="none" stroke="#2B1D19" strokeWidth="2.2" strokeLinecap="round" />
        )}
        {(merged.expression === 'smile' || merged.expression === 'calm' || merged.expression === 'wink') && (
          <path d="M52 69.5 Q60 76 68 69.5" fill="none" stroke="#B6503C" strokeWidth="2.3" strokeLinecap="round" />
        )}

        {/* Front Hair Layer with Bang Shadow & Specular Highlight */}
        <g filter={`url(#${bangShadowId})`}>
          {merged.hair === 'waves' && (
            <path
              d="M33 50 C34 30, 48 24, 60 24 C74 24, 86 31, 87 50 C81 40, 71 37, 62 39 C53 41, 42 40, 33 50 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'bob' && (
            <path
              d="M33 48 C35 30, 48 24, 60 24 C73 24, 85 30, 87 48 C78 39, 64 38, 46 41 C40 42, 36 45, 33 48 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'curly' && (
            <g fill={`url(#${hairGradId})`}>
              <circle cx="44" cy="34" r="9.5" />
              <circle cx="59" cy="30.5" r="10.5" />
              <circle cx="75" cy="34" r="9.5" />
            </g>
          )}
          {merged.hair === 'bun' && (
            <path
              d="M34 48 C35 30, 47 25, 60 25 C73 25, 85 30, 86 48 C78 39, 68 37, 60 37 C52 37, 42 39, 34 48 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'fade' && (
            <path
              d="M34 47 C35 28, 47 24, 60 24 C73 24, 85 28, 86 47 C82 37, 73 34, 60 34 C47 34, 38 37, 34 47 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'parted' && (
            <path
              d="M34 49 C35 29, 48 24, 62 25 C76 26, 86 33, 86 48 C76 38, 62 35, 48 41 C41 44, 37 47, 34 49 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'buzz' && (
            <path
              d="M35 46 C36 30, 48 27, 60 27 C72 27, 84 30, 85 46 C81 38, 71 36, 60 36 C49 36, 39 38, 35 46 Z"
              fill={`url(#${hairGradId})`}
              opacity="0.72"
            />
          )}
          {merged.hair === 'quiff' && (
            <path
              d="M34 48 C34 31, 43 20, 58 19 C73 18, 86 27, 86 47 C79 37, 69 32, 57 34 C46 36, 39 40, 34 48 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'slick' && (
            <path
              d="M34 48 C34 29, 46 22, 60 22 C74 22, 86 29, 86 48 C83 36, 73 32, 60 32 C47 32, 37 36, 34 48 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
          {merged.hair === 'middle' && (
            <path
              d="M33 50 C34 30, 47 24, 60 25 C73 24, 86 30, 87 50 C81 40, 69 36, 60 33 C51 36, 39 40, 33 50 Z"
              fill={`url(#${hairGradId})`}
            />
          )}
        </g>

        {/* Headwear Layer (moved to Outfit section, independent of hair) */}
        {merged.headwear === 'headband' && (
          <path
            d="M35 43 Q60 33 85 43"
            fill="none"
            stroke={outfitColor.accent}
            strokeWidth="5.8"
            strokeLinecap="round"
          />
        )}
        {merged.headwear === 'beanie' && (
          <g filter={`url(#${bangShadowId})`}>
            <path
              d="M33 46 C35 23, 47 18, 60 18 C73 18, 85 23, 87 46 Z"
              fill={`url(#${outfitGradId})`}
            />
            <rect x="31" y="39" width="58" height="9.5" rx="4.75" fill={outfitColor.accent} />
          </g>
        )}

        {/* Glossy Clay Hair Specular Arc */}
        {merged.hair !== 'none' && merged.headwear !== 'beanie' && (
          <path
            d="M44 31 Q54 26 65 29"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {/* Eyewear & Headphones */}
        {merged.accessory === 'round-glasses' && (
          <g fill="rgba(255,255,255,0.08)" stroke="#EAE7E0" strokeWidth="2.3">
            <circle cx="48" cy="56" r="8.6" />
            <circle cx="72" cy="56" r="8.6" />
            <path d="M56.6 56 Q60 54 63.4 56" fill="none" />
          </g>
        )}
        {merged.accessory === 'bold-frames' && (
          <g fill="rgba(23,23,23,0.16)" stroke="#171717" strokeWidth="2.7">
            <rect x="39" y="49" width="17" height="13" rx="4" />
            <rect x="64" y="49" width="17" height="13" rx="4" />
            <line x1="56" y1="55" x2="64" y2="55" />
          </g>
        )}
        {merged.accessory === 'browline' && (
          <g>
            <rect x="39" y="50" width="17" height="12" rx="3.5" fill="rgba(255,255,255,0.08)" stroke="#8B847A" strokeWidth="1.6" />
            <rect x="64" y="50" width="17" height="12" rx="3.5" fill="rgba(255,255,255,0.08)" stroke="#8B847A" strokeWidth="1.6" />
            <path d="M38 51 Q47.5 47.5 57 51" fill="none" stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M63 51 Q72.5 47.5 82 51" fill="none" stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="56" y1="54" x2="64" y2="54" stroke="#8B847A" strokeWidth="1.8" />
          </g>
        )}
        {merged.accessory === 'aviators' && (
          <g>
            <path d="M38 50 L56 50 C57 59, 52 64, 47 64 C41 64, 38 58, 38 50 Z" fill="rgba(23,23,23,0.58)" stroke="#D8AD60" strokeWidth="1.8" />
            <path d="M64 50 L82 50 C82 58, 79 64, 73 64 C68 64, 63 59, 64 50 Z" fill="rgba(23,23,23,0.58)" stroke="#D8AD60" strokeWidth="1.8" />
            <line x1="55" y1="51" x2="65" y2="51" stroke="#D8AD60" strokeWidth="1.8" />
          </g>
        )}
        {merged.accessory === 'headphones' && (
          <g filter={`url(#${bangShadowId})`}>
            <path
              d="M30 58 C28 31, 43 21, 60 21 C77 21, 92 31, 90 58"
              fill="none"
              stroke="#242321"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <rect x="24" y="49" width="9.5" height="20" rx="4.75" fill="#353432" stroke="#55B99B" strokeWidth="1.5" />
            <rect x="86.5" y="49" width="9.5" height="20" rx="4.75" fill="#353432" stroke="#55B99B" strokeWidth="1.5" />
          </g>
        )}
        {merged.accessory === 'earbuds' && (
          <g fill="#F1F0ED" stroke="rgba(0,0,0,0.22)" strokeWidth="0.8">
            <rect x="31.5" y="59" width="3.5" height="10" rx="1.75" />
            <circle cx="33.5" cy="59.5" r="2.6" />
            <rect x="85" y="59" width="3.5" height="10" rx="1.75" />
            <circle cx="86.5" cy="59.5" r="2.6" />
          </g>
        )}
      </g>
    </svg>
  );
}
