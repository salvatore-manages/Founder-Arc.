import { CompanionAccessoryId, CompanionBehaviorState, CompanionSpecies } from '../types/founder';
import { getSpeciesMeta } from '../utils/petLogic';

interface CompanionArtworkProps {
  species: CompanionSpecies;
  state: CompanionBehaviorState;
  accessory?: CompanionAccessoryId | null;
  facing?: 'left' | 'right';
  size?: number;
  className?: string;
}

export function CompanionArtwork({
  species,
  state,
  accessory = null,
  facing = 'right',
  size = 84,
  className = '',
}: CompanionArtworkProps) {
  const meta = getSpeciesMeta(species);
  const isSleepy = state === 'SLEEPING' || state === 'RESTING';
  const isJoyful = state === 'HAPPY' || state === 'CELEBRATING';
  const isCurious = state === 'CURIOUS';

  const motionClass =
    state === 'CELEBRATING'
      ? 'pet-celebrate'
      : state === 'WALKING'
        ? 'pet-walk'
        : state === 'HAPPY'
          ? 'pet-thrive'
          : isSleepy
            ? 'pet-sleep'
            : 'pet-idle';

  const flipStyle = facing === 'left' ? { transform: 'scaleX(-1)' } : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 114"
      className={`overflow-visible select-none shrink-0 ${className}`}
      style={flipStyle}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse
        cx="60"
        cy="101"
        rx={state === 'SLEEPING' ? 30 : 25}
        ry="4.5"
        fill="#181715"
        opacity="0.12"
      />

      <g className={motionClass}>
        {/* Sparkles during HAPPY / CELEBRATING */}
        {isJoyful && (
          <g fill="#E8835A">
            <path
              className="pet-sparkle"
              d="M22 30 L24 23 L26 30 L33 32 L26 34 L24 41 L22 34 L15 32 Z"
            />
            <path
              className="pet-sparkle"
              style={{ animationDelay: '0.7s' }}
              fill="#699E76"
              d="M97 24 L98.5 19 L100 24 L105 25.5 L100 27 L98.5 32 L97 27 L92 25.5 Z"
            />
          </g>
        )}

        {/* Question spark when CURIOUS */}
        {isCurious && (
          <circle cx="92" cy="24" r="3" fill="#4B3E7F" opacity="0.65" />
        )}

        {/* Sleepy Zs */}
        {isSleepy && (
          <g fill={meta.accentColor} opacity="0.72" fontFamily="var(--font-mono)" fontWeight="600">
            <text x="84" y="34" fontSize="13">
              z
            </text>
            <text x="94" y="21" fontSize="9">
              z
            </text>
          </g>
        )}

        {/* Tails behind body */}
        {(species === 'cat' || species === 'fox') && (
          <g className={isSleepy ? '' : 'pet-tail'} style={{ transformOrigin: '34px 80px' }}>
            <path
              d={
                species === 'fox'
                  ? 'M34 78 C12 74, 8 54, 21 50 C27 48, 31 58, 33 70 Z'
                  : 'M34 80 C16 78, 12 58, 22 54 C25 53, 27 56, 26 60 C22 63, 24 72, 34 73'
              }
              fill={species === 'fox' ? '#E57A4B' : meta.bodyColor}
              stroke={meta.strokeColor}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {species === 'fox' && (
              <path
                d="M17 51 C21 48, 25 52, 22 58 L16 57 Z"
                fill="#FFF8F0"
              />
            )}
          </g>
        )}

        {species === 'dog' && (
          <g className={isSleepy ? '' : 'pet-tail'} style={{ transformOrigin: '34px 80px' }}>
            <path
              d="M34 79 C20 75, 16 62, 22 58 C27 55, 29 66, 36 73"
              fill={meta.accentColor}
              stroke={meta.strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {species === 'bunny' && (
          <circle cx="32" cy="82" r="7.5" fill="#FFFDFD" stroke={meta.strokeColor} strokeWidth="2.4" />
        )}

        {/* Species-specific ears */}
        {species === 'cat' && (
          <g>
            <g className={isSleepy ? '' : 'pet-ear-twitch'} style={{ transformOrigin: '42px 46px' }}>
              <path d="M35 50 L39 27 L54 42 Z" fill={meta.bodyColor} stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M40 44 L42 33 L49 41 Z" fill={meta.cheekColor} opacity="0.7" />
            </g>
            <path d="M85 50 L81 27 L66 42 Z" fill={meta.bodyColor} stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M80 44 L78 33 L71 41 Z" fill={meta.cheekColor} opacity="0.7" />
          </g>
        )}

        {species === 'fox' && (
          <g>
            <g className={isSleepy ? '' : 'pet-ear-twitch'} style={{ transformOrigin: '42px 46px' }}>
              <path d="M33 50 L36 22 L55 41 Z" fill="#E57A4B" stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M39 44 L40 30 L49 41 Z" fill="#FFF6ED" />
            </g>
            <path d="M87 50 L84 22 L65 41 Z" fill="#E57A4B" stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M81 44 L80 30 L71 41 Z" fill="#FFF6ED" />
          </g>
        )}

        {species === 'dog' && (
          <g>
            <path d="M34 49 C22 50, 19 72, 29 74 C34 75, 37 64, 37 54 Z" fill={meta.accentColor} stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M86 49 C98 50, 101 72, 91 74 C86 75, 83 64, 83 54 Z" fill={meta.accentColor} stroke={meta.strokeColor} strokeWidth="2.6" strokeLinejoin="round" />
          </g>
        )}

        {species === 'bunny' && (
          <g>
            <g className={isSleepy ? '' : 'pet-ear-twitch'} style={{ transformOrigin: '45px 44px' }}>
              <ellipse cx="46" cy="24" rx="8.5" ry="18" transform="rotate(-10 46 24)" fill={meta.bodyColor} stroke={meta.strokeColor} strokeWidth="2.6" />
              <ellipse cx="46" cy="25" rx="4.2" ry="11" transform="rotate(-10 46 25)" fill={meta.cheekColor} opacity="0.7" />
            </g>
            <ellipse cx="74" cy="25" rx="8.5" ry="18" transform="rotate(11 74 25)" fill={meta.bodyColor} stroke={meta.strokeColor} strokeWidth="2.6" />
            <ellipse cx="74" cy="26" rx="4.2" ry="11" transform="rotate(11 74 26)" fill={meta.cheekColor} opacity="0.7" />
          </g>
        )}

        {/* Head sprout accessory */}
        {accessory === 'sprout' && (
          <g>
            <path d="M60 40 Q60 28 60 24" stroke="#4D8A5E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M60 27 C52 18, 43 22, 48 29 C52 33, 57 30, 60 27 Z" fill="#68A878" />
            <path d="M60 27 C67 17, 77 21, 72 29 C68 33, 63 30, 60 27 Z" fill="#4D8A5E" />
          </g>
        )}

        {/* Penguin flippers */}
        {species === 'penguin' && (
          <g>
            <ellipse cx="29" cy="70" rx="7" ry="16" transform="rotate(18 29 70)" fill="#303946" stroke={meta.strokeColor} strokeWidth="2.5" />
            <ellipse cx="91" cy="70" rx="7" ry="16" transform="rotate(-18 91 70)" fill="#303946" stroke={meta.strokeColor} strokeWidth="2.5" />
          </g>
        )}

        {/* Main Body Silhouette */}
        <path
          d={
            species === 'penguin'
              ? 'M32 68 C32 34, 88 34, 88 68 C88 89, 77 96, 60 96 C43 96, 32 89, 32 68 Z'
              : 'M29 69 C29 40, 91 40, 91 69 C91 88, 79 96, 60 96 C41 96, 29 88, 29 69 Z'
          }
          fill={species === 'fox' ? '#E57A4B' : meta.bodyColor}
          stroke={meta.strokeColor}
          strokeWidth="2.7"
          strokeLinejoin="round"
        />

        {/* Belly / Face patches */}
        {species === 'penguin' && (
          <ellipse cx="60" cy="72" rx="20" ry="20" fill="#FFFDF9" />
        )}
        {species === 'fox' && (
          <path
            d="M31 71 C38 66, 48 67, 60 72 C72 67, 82 66, 89 71 C86 88, 75 95, 60 95 C45 95, 34 88, 31 71 Z"
            fill="#FFF7EF"
          />
        )}
        {species === 'dog' && (
          <ellipse cx="68" cy="64" rx="12" ry="11" fill="#E6C6A4" opacity="0.55" />
        )}

        {/* Cheeks */}
        <ellipse cx="42" cy="71" rx="5.5" ry="3.2" fill={meta.cheekColor} opacity="0.9" />
        <ellipse cx="78" cy="71" rx="5.5" ry="3.2" fill={meta.cheekColor} opacity="0.9" />

        {/* Builder Beanie Accessory */}
        {accessory === 'beanie' && (
          <g>
            <path d="M36 47 C38 29, 82 29, 84 47 Z" fill="#E8835A" stroke={meta.strokeColor} strokeWidth="2.4" strokeLinejoin="round" />
            <rect x="34" y="42" width="52" height="9" rx="4.5" fill="#181715" />
            <circle cx="60" cy="27" r="4.5" fill="#FBF1CF" stroke={meta.strokeColor} strokeWidth="2" />
          </g>
        )}

        {/* Eyes */}
        {isJoyful ? (
          <g stroke={species === 'penguin' ? '#1B222C' : meta.strokeColor} strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M44 63 Q48 58 52 63" />
            <path d="M68 63 Q72 58 76 63" />
          </g>
        ) : isSleepy ? (
          <g stroke={species === 'penguin' ? '#1B222C' : meta.strokeColor} strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M44 64 Q48 67 52 64" />
            <path d="M68 64 Q72 67 76 64" />
          </g>
        ) : (
          <g className="pet-eye-blink">
            <circle cx="48" cy="63" r="3.6" fill={species === 'penguin' ? '#1B222C' : meta.strokeColor} />
            <circle cx="72" cy="63" r="3.6" fill={species === 'penguin' ? '#1B222C' : meta.strokeColor} />
            <circle cx="49.3" cy="61.7" r="1.2" fill="#FFFFFF" />
            <circle cx="73.3" cy="61.7" r="1.2" fill="#FFFFFF" />
          </g>
        )}

        {/* Round Glasses Accessory */}
        {accessory === 'glasses' && (
          <g stroke="#181715" strokeWidth="2.1" fill="none">
            <circle cx="48" cy="63" r="8.5" />
            <circle cx="72" cy="63" r="8.5" />
            <line x1="56.5" y1="63" x2="63.5" y2="63" />
          </g>
        )}

        {/* Nose / Beak / Mouth */}
        {species === 'penguin' ? (
          <path d="M55 68 L65 68 L60 75 Z" fill="#F0A44B" stroke="#1B222C" strokeWidth="2" strokeLinejoin="round" />
        ) : (
          <g>
            <ellipse cx="60" cy="68" rx="2.8" ry="2" fill={meta.strokeColor} />
            <path
              d={
                isJoyful
                  ? 'M53 73 Q60 79 67 73'
                  : isSleepy
                    ? 'M57 73 L63 73'
                    : 'M55 72 Q60 75.5 65 72'
              }
              fill="none"
              stroke={meta.strokeColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Cozy Scarf Accessory */}
        {accessory === 'scarf' && (
          <g>
            <path d="M35 80 Q60 88 85 80 L83 89 Q60 95 37 89 Z" fill="#6F8EC2" stroke={meta.strokeColor} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M68 85 L75 99 L67 100 L62 87 Z" fill="#4E6EA3" stroke={meta.strokeColor} strokeWidth="2" strokeLinejoin="round" />
          </g>
        )}

        {/* Star Pin Accessory */}
        {accessory === 'star_pin' && (
          <path
            d="M44 79 L46 83 L50 83.5 L47 86.2 L47.8 90 L44 88 L40.2 90 L41 86.2 L38 83.5 L42 83 Z"
            fill="#F4C753"
            stroke="#181715"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )}

        {/* Little feet */}
        <g
          fill={species === 'penguin' ? '#F0A44B' : meta.bodyColor}
          stroke={meta.strokeColor}
          strokeWidth="2.4"
        >
          <ellipse cx="46" cy="95" rx="6.5" ry="3.4" />
          <ellipse cx="74" cy="95" rx="6.5" ry="3.4" />
        </g>
      </g>
    </svg>
  );
}
