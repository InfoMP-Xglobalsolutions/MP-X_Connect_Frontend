import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, Smile, ThumbsUp, Heart, Sparkles, X } from '@/icons/pageIcons';

const EMOJI_CATEGORIES = [
  {
    id: 'smileys',
    name: 'Smileys',
    icon: Smile,
    emojis: [
      { char: '😀', name: 'grinning face happy smile' },
      { char: '😃', name: 'grinning face big eyes smile' },
      { char: '😄', name: 'grinning face smiling eyes smile' },
      { char: '😁', name: 'beaming face smiling eyes smile' },
      { char: '😆', name: 'grinning squinting face laugh' },
      { char: '😅', name: 'sweat smile relief' },
      { char: '😂', name: 'tears of joy laugh lol' },
      { char: '🤣', name: 'rolling on the floor laughing rofl' },
      { char: '🥲', name: 'smiling face with tear' },
      { char: '☺️', name: 'smiling face pleased' },
      { char: '😊', name: 'smiling face with smiling eyes blush' },
      { char: '😇', name: 'smiling face with halo angel innocent' },
      { char: '🙂', name: 'slightly smiling face' },
      { char: '🙃', name: 'upside down face sarcasm silly' },
      { char: '😉', name: 'winking face wink' },
      { char: '😌', name: 'relieved face calm peace' },
      { char: '😍', name: 'heart eyes love adore' },
      { char: '🥰', name: 'smiling face with hearts love' },
      { char: '😘', name: 'face blowing a kiss kiss love' },
      { char: '😗', name: 'kissing face' },
      { char: '😙', name: 'kissing face with smiling eyes' },
      { char: '😚', name: 'kissing face with closed eyes' },
      { char: '😋', name: 'face savoring food delicious yum' },
      { char: '😛', name: 'face with tongue playful' },
      { char: '😝', name: 'squinting face with tongue playful' },
      { char: '😜', name: 'winking face with tongue playful' },
      { char: '🤪', name: 'zany face crazy wild' },
      { char: '🤨', name: 'face with raised eyebrow suspicious skeptical' },
      { char: '🧐', name: 'face with monocle curious classy' },
      { char: '🤓', name: 'nerd face smart geek' },
      { char: '😎', name: 'smiling face with sunglasses cool awesome' },
      { char: '🥸', name: 'disguised face disguise incognito' },
      { char: '🤩', name: 'star struck excited amazed' },
      { char: '🥳', name: 'partying face celebrate birthday party' },
      { char: '😏', name: 'smirking face sly' },
      { char: '😒', name: 'unamused face unimpressed' },
      { char: '😞', name: 'disappointed face sad' },
      { char: '😔', name: 'pensive face sorrowful' },
      { char: '😟', name: 'worried face concern' },
      { char: '😕', name: 'confused face unsure' },
      { char: '🙁', name: 'slightly frowning face unhappy' },
      { char: '☹️', name: 'frowning face sad' },
      { char: '😣', name: 'persevering face struggle' },
      { char: '😖', name: 'confounded face distressed' },
      { char: '😫', name: 'tired face exhausted' },
      { char: '😩', name: 'weary face stressed' },
      { char: '🥺', name: 'pleading face puppy eyes please' },
      { char: '😢', name: 'crying face sad tear' },
      { char: '😭', name: 'loudly crying face bawling sob' },
      { char: '😤', name: 'face with steam from nose proud' },
      { char: '😠', name: 'angry face mad' },
      { char: '😡', name: 'pouting face rage fury' },
      { char: '🤬', name: 'cursing face swear mad' },
      { char: '🤯', name: 'exploding head mind blown shock' },
      { char: '😳', name: 'flushed face embarrassed surprise' },
      { char: '🥵', name: 'hot face sweating summer heat' },
      { char: '🥶', name: 'cold face freezing winter ice' },
      { char: '😱', name: 'screaming in fear shock scare' },
      { char: '😨', name: 'fearful face scared' },
      { char: '😰', name: 'anxious face with sweat nervous' },
      { char: '😥', name: 'sad but relieved face phew' },
      { char: '😓', name: 'downcast face with sweat stress' },
      { char: '🤗', name: 'hugging face hug warmth' },
      { char: '🤔', name: 'thinking face hmm wonder' },
      { char: '🤭', name: 'face with hand over mouth oops chuckle' },
      { char: '🤫', name: 'shushing face quiet secret' },
      { char: '🤥', name: 'lying face pinocchio liar' },
      { char: '😶', name: 'face without mouth silent blank' },
      { char: '😐', name: 'neutral face straight poker' },
      { char: '😑', name: 'expressionless face blank' },
      { char: '😬', name: 'grimacing face awkward cringe' },
      { char: '🙄', name: 'face with rolling eyes eye roll whatever' },
      { char: '😯', name: 'hushed face surprise' },
      { char: '😦', name: 'frowning face with open mouth' },
      { char: '😧', name: 'anguished face painful' },
      { char: '😮', name: 'face with open mouth wow oh' },
      { char: '😲', name: 'astonished face stunned' },
      { char: '🥱', name: 'yawning face sleepy bored' },
      { char: '😴', name: 'sleeping face zzz rest bedtime' },
      { char: '🤤', name: 'drooling face hungry asleep' },
      { char: '😪', name: 'sleepy face nap' },
      { char: '😵', name: 'dizzy face knockout' },
      { char: '🤐', name: 'zipper mouth face mute confidential' },
      { char: '🥴', name: 'woozy face dizzy intoxicated' },
      { char: '🤢', name: 'nauseated face sick gross' },
      { char: '🤮', name: 'vomiting face puke sick' },
      { char: '🤧', name: 'sneezing face tissue cold flu' },
      { char: '😷', name: 'face with medical mask doctor sick covid' },
      { char: '🤒', name: 'face with thermometer fever sick' },
      { char: '🤕', name: 'face with head bandage hurt injured' },
    ],
  },
  {
    id: 'gestures',
    name: 'Gestures',
    icon: ThumbsUp,
    emojis: [
      { char: '👍', name: 'thumbs up ok good yes like approve' },
      { char: '👎', name: 'thumbs down bad no dislike disapprove' },
      { char: '👊', name: 'oncoming fist bump' },
      { char: '✊', name: 'raised fist power strength' },
      { char: '🤛', name: 'left facing fist' },
      { char: '🤜', name: 'right facing fist' },
      { char: '🤞', name: 'crossed fingers luck wish' },
      { char: '✌️', name: 'victory hand peace two' },
      { char: '🤟', name: 'love you gesture ily' },
      { char: '🤘', name: 'sign of the horns rock on metal' },
      { char: '👌', name: 'ok hand perfect fine' },
      { char: '🤌', name: 'pinched fingers italian chef kiss' },
      { char: '🤏', name: 'pinching hand tiny small bit' },
      { char: '👈', name: 'backhand index pointing left' },
      { char: '👉', name: 'backhand index pointing right' },
      { char: '👆', name: 'backhand index pointing up' },
      { char: '👇', name: 'backhand index pointing down' },
      { char: '☝️', name: 'index pointing up point number one' },
      { char: '✋', name: 'raised hand stop five high five' },
      { char: '🤚', name: 'raised back of hand' },
      { char: '🖐️', name: 'hand with fingers splayed five' },
      { char: '🖖', name: 'vulcan salute spock live long prosper' },
      { char: '👋', name: 'waving hand hello hi goodbye bye' },
      { char: '🤙', name: 'call me hand phone shaka hang loose' },
      { char: '💪', name: 'flexed biceps muscle strong gym flex' },
      { char: '🦾', name: 'mechanical arm bionic robot' },
      { char: '🖕', name: 'middle finger offensive rude' },
      { char: '✍️', name: 'writing hand write notes pen' },
      { char: '🙏', name: 'folded hands pray please thanks namaste grateful' },
      { char: '🤝', name: 'handshake deal agree partner partner' },
      { char: '👏', name: 'clapping hands applause bravo well done' },
      { char: '🙌', name: 'raising hands celebration praise hooray' },
      { char: '👐', name: 'open hands hug butterfly' },
      { char: '🤲', name: 'palms up together prayer offer' },
    ],
  },
  {
    id: 'hearts',
    name: 'Hearts & Love',
    icon: Heart,
    emojis: [
      { char: '❤️', name: 'red heart love passion romance' },
      { char: '🧡', name: 'orange heart warm care' },
      { char: '💛', name: 'yellow heart friendship happiness' },
      { char: '💚', name: 'green heart nature envy jealousy' },
      { char: '💙', name: 'blue heart trust peace loyalty' },
      { char: '💜', name: 'purple heart luxury magic' },
      { char: '🖤', name: 'black heart dark sorrow grief' },
      { char: '🤍', name: 'white heart pure angel peace' },
      { char: '🤎', name: 'brown heart earth chocolate' },
      { char: '💔', name: 'broken heart heartbreak break up sad' },
      { char: '❣️', name: 'heart exclamation love attention' },
      { char: '💕', name: 'two hearts love floating' },
      { char: '💞', name: 'revolving hearts love connection' },
      { char: '💓', name: 'beating heart pulse love excited' },
      { char: '💗', name: 'growing heart love expanding' },
      { char: '💖', name: 'sparkling heart glitter shine love' },
      { char: '💘', name: 'heart with arrow cupid love match' },
      { char: '💝', name: 'heart with ribbon gift love valentine' },
      { char: '💟', name: 'heart decoration symbol' },
    ],
  },
  {
    id: 'objects',
    name: 'Objects & Symbols',
    icon: Sparkles,
    emojis: [
      { char: '🔥', name: 'fire flame hot lit trending burning' },
      { char: '✨', name: 'sparkles shine magic clean stars' },
      { char: '🌟', name: 'glowing star shine success bright' },
      { char: '💥', name: 'collision boom bang impact' },
      { char: '⚡', name: 'high voltage lightning bolt power electric fast' },
      { char: '💯', name: 'hundred points score perfect keep it 100' },
      { char: '🎯', name: 'bullseye direct hit goal target aim' },
      { char: '🚀', name: 'rocket ship blast off moon launch fast' },
      { char: '🎉', name: 'party popper celebrate congratulation tada' },
      { char: '🎊', name: 'confetti ball celebration party' },
      { char: '🏆', name: 'trophy champion win winner victory' },
      { char: '💡', name: 'light bulb idea inspiration smart eureka' },
      { char: '☕', name: 'hot beverage coffee tea morning break' },
      { char: '🍕', name: 'pizza slice food cheese fast food' },
      { char: '💻', name: 'laptop computer code tech developer macbook' },
      { char: '📱', name: 'mobile phone smartphone call text' },
      { char: '✉️', name: 'envelope email mail message contact' },
      { char: '📌', name: 'pushpin pin remember note location' },
      { char: '📎', name: 'paperclip attach attachment file' },
      { char: '🔒', name: 'locked lock secure security private safe' },
      { char: '🔑', name: 'key password unlock secret access' },
      { char: '🔔', name: 'bell notification alert alarm reminder' },
      { char: '📢', name: 'loudspeaker announcement broadcast news' },
      { char: '📣', name: 'megaphone cheer announcement shout' },
      { char: '💬', name: 'speech balloon comment message chat' },
      { char: '💭', name: 'thought balloon thinking dream imagine' },
      { char: '🎁', name: 'wrapped gift present birthday surprise' },
      { char: '🎈', name: 'balloon birthday party float celebration' },
      { char: '💎', name: 'gem stone diamond precious jewelry luxury' },
      { char: '⏳', name: 'hourglass not done time loading waiting' },
      { char: '⌛', name: 'hourglass done time over timeout' },
      { char: '⏰', name: 'alarm clock time wake up schedule' },
      { char: '📈', name: 'chart increasing upward trend profit growth' },
      { char: '📉', name: 'chart decreasing downward trend loss drop' },
      { char: '📊', name: 'bar chart analytics report statistics metrics' },
      { char: '📝', name: 'memo document notes write pencil' },
      { char: '📅', name: 'calendar date schedule event appointment' },
      { char: '🔍', name: 'magnifying glass search find inspect' },
      { char: '✅', name: 'check mark button verified done complete yes' },
    ],
  },
];

export const EmojiPicker = ({ onSelectEmoji, onClose }) => {
  const [activeTab, setActiveTab] = useState('smileys');
  const [searchQuery, setSearchQuery] = useState('');
  const pickerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(e.target) &&
        !e.target.closest('.emoji-toggle-btn')
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Filter emojis based on search query
  const filteredEmojis = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase().trim();
    const matches = [];
    const seen = new Set();

    for (const cat of EMOJI_CATEGORIES) {
      for (const item of cat.emojis) {
        if (!seen.has(item.char) && (item.name.includes(q) || item.char.includes(q))) {
          seen.add(item.char);
          matches.push(item);
        }
      }
    }
    return matches;
  }, [searchQuery]);

  const currentCategory = useMemo(() => {
    return EMOJI_CATEGORIES.find((cat) => cat.id === activeTab) || EMOJI_CATEGORIES[0];
  }, [activeTab]);

  return (
    <div
      ref={pickerRef}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-14 left-2 sm:left-3 z-50 w-[300px] sm:w-[330px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 flex flex-col overflow-hidden animate-fade-in select-none"
    >
      {/* Search Header */}
      <div className="p-2 border-b border-slate-100 dark:border-slate-700/60 flex items-center gap-2">
        <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-900/60 rounded-xl text-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search emojis..."
            className="w-full bg-transparent border-0 focus:outline-none text-xs text-[#172033] dark:text-slate-100 placeholder-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs (hidden during search) */}
      {!searchQuery && (
        <div className="flex items-center justify-between px-2 pt-1 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/30">
          {EMOJI_CATEGORIES.map((cat) => {
            const IconComponent = cat.icon;
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`flex-1 py-1.5 flex items-center justify-center border-b-2 text-xs transition-colors ${
                  isActive
                    ? 'border-[#3155D9] text-[#3155D9] dark:text-blue-400'
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
                title={cat.name}
              >
                <IconComponent className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      )}

      {/* Emojis Grid */}
      <div className="h-56 overflow-y-auto p-2">
        {filteredEmojis ? (
          filteredEmojis.length > 0 ? (
            <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
              {filteredEmojis.map((item) => (
                <button
                  key={item.char}
                  type="button"
                  onClick={() => onSelectEmoji(item.char)}
                  className="w-8 h-8 flex items-center justify-center text-xl rounded-lg hover:scale-125 active:scale-110 hover:bg-slate-100 dark:hover:bg-slate-700 transition-transform leading-none"
                  title={item.name}
                >
                  {item.char}
                </button>
              ))}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs text-center p-4">
              <span>No emojis found for "{searchQuery}"</span>
            </div>
          )
        ) : (
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 px-1">
              {currentCategory.name}
            </div>
            <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
              {currentCategory.emojis.map((item) => (
                <button
                  key={item.char}
                  type="button"
                  onClick={() => onSelectEmoji(item.char)}
                  className="w-8 h-8 flex items-center justify-center text-xl rounded-lg hover:scale-125 active:scale-110 hover:bg-slate-100 dark:hover:bg-slate-700 transition-transform leading-none"
                  title={item.name}
                >
                  {item.char}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmojiPicker;
