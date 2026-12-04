/**
 * Standard Unicode Emoji Categories
 */
export const EMOJI_CATEGORIES = [
  { id: 'smileys', name: 'Smileys & Emotion', icon: '😀' },
  { id: 'people', name: 'People & Body', icon: '👋' },
  { id: 'animals', name: 'Animals & Nature', icon: '🐵' },
  { id: 'food', name: 'Food & Drink', icon: '🍇' },
  { id: 'travel', name: 'Travel & Places', icon: '🌍' },
  { id: 'activities', name: 'Activities', icon: '🎃' },
  { id: 'objects', name: 'Objects', icon: '👓' },
  { id: 'symbols', name: 'Symbols', icon: '🏧' },
  { id: 'flags', name: 'Flags', icon: '🏁' },
];

const emojiGroups = [
  {
    name: 'Smileys & Emotion',
    slug: 'smileys_emotion',
    emojis: [
      { emoji: '😀', name: 'grinning face', slug: 'grinning_face' },
      { emoji: '😃', name: 'grinning face with big eyes', slug: 'grinning_face_with_big_eyes' },
      { emoji: '😄', name: 'grinning face with smiling eyes', slug: 'grinning_face_with_smiling_eyes' },
      { emoji: '😁', name: 'beaming face with smiling eyes', slug: 'beaming_face_with_smiling_eyes' },
      { emoji: '😆', name: 'grinning squinting face', slug: 'grinning_squinting_face' },
      { emoji: '😅', name: 'grinning face with sweat', slug: 'grinning_face_with_sweat' },
      { emoji: '🤣', name: 'rolling on the floor laughing', slug: 'rolling_on_the_floor_laughing' },
      { emoji: '😂', name: 'face with tears of joy', slug: 'face_with_tears_of_joy' },
      { emoji: '🙂', name: 'slightly smiling face', slug: 'slightly_smiling_face' },
      { emoji: '🙃', name: 'upside-down face', slug: 'upside_down_face' },
      { emoji: '😉', name: 'winking face', slug: 'winking_face' },
      { emoji: '😊', name: 'smiling face with smiling eyes', slug: 'smiling_face_with_smiling_eyes' },
      { emoji: '😇', name: 'smiling face with halo', slug: 'smiling_face_with_halo' },
      { emoji: '🥰', name: 'smiling face with hearts', slug: 'smiling_face_with_hearts' },
      { emoji: '😍', name: 'smiling face with heart-eyes', slug: 'smiling_face_with_heart_eyes' },
      { emoji: '🤩', name: 'star-struck', slug: 'star_struck' },
      { emoji: '😘', name: 'face blowing a kiss', slug: 'face_blowing_a_kiss' },
      { emoji: '😋', name: 'face savoring food', slug: 'face_savoring_food' },
      { emoji: '😛', name: 'face with tongue', slug: 'face_with_tongue' },
      { emoji: '😜', name: 'winking face with tongue', slug: 'winking_face_with_tongue' },
      { emoji: '🤪', name: 'zany face', slug: 'zany_face' },
      { emoji: '🤑', name: 'money-mouth face', slug: 'money_mouth_face' },
      { emoji: '🤗', name: 'smiling face with open hands', slug: 'smiling_face_with_open_hands' },
      { emoji: '🤫', name: 'shushing face', slug: 'shushing_face' },
      { emoji: '🤔', name: 'thinking face', slug: 'thinking_face' },
      { emoji: '🤐', name: 'zipper-mouth face', slug: 'zipper_mouth_face' },
      { emoji: '🤨', name: 'face with raised eyebrow', slug: 'face_with_raised_eyebrow' },
      { emoji: '😐', name: 'neutral face', slug: 'neutral_face' },
      { emoji: '😑', name: 'expressionless face', slug: 'expressionless_face' },
      { emoji: '😏', name: 'smirking face', slug: 'smirking_face' },
      { emoji: '😒', name: 'unamused face', slug: 'unamused_face' },
      { emoji: '🙄', name: 'face with rolling eyes', slug: 'face_with_rolling_eyes' },
      { emoji: '😬', name: 'grimacing face', slug: 'grimacing_face' },
      { emoji: '😌', name: 'relieved face', slug: 'relieved_face' },
      { emoji: '😔', name: 'pensive face', slug: 'pensive_face' },
      { emoji: '😴', name: 'sleeping face', slug: 'sleeping_face' },
      { emoji: '😷', name: 'face with medical mask', slug: 'face_with_medical_mask' },
      { emoji: '🤢', name: 'nauseated face', slug: 'nauseated_face' },
      { emoji: '🤮', name: 'face vomiting', slug: 'face_vomiting' },
      { emoji: '🥵', name: 'hot face', slug: 'hot_face' },
      { emoji: '🥶', name: 'cold face', slug: 'cold_face' },
      { emoji: '😵', name: 'knocked-out face', slug: 'knocked_out_face' },
      { emoji: '🤯', name: 'exploding head', slug: 'exploding_head' },
      { emoji: '🥳', name: 'partying face', slug: 'partying_face' },
      { emoji: '😎', name: 'smiling face with sunglasses', slug: 'smiling_face_with_sunglasses' },
      { emoji: '🤓', name: 'nerd face', slug: 'nerd_face' },
      { emoji: '❤️', name: 'red heart', slug: 'red_heart' },
      { emoji: '🧡', name: 'orange heart', slug: 'orange_heart' },
      { emoji: '💛', name: 'yellow heart', slug: 'yellow_heart' },
      { emoji: '💚', name: 'green heart', slug: 'green_heart' },
      { emoji: '💙', name: 'blue heart', slug: 'blue_heart' },
      { emoji: '💜', name: 'purple heart', slug: 'purple_heart' },
      { emoji: '🖤', name: 'black heart', slug: 'black_heart' },
      { emoji: '🤍', name: 'white heart', slug: 'white_heart' },
      { emoji: '💔', name: 'broken heart', slug: 'broken_heart' },
      { emoji: '🔥', name: 'fire', slug: 'fire' },
      { emoji: '✨', name: 'sparkles', slug: 'sparkles' },
      { emoji: '🎉', name: 'party popper', slug: 'party_popper' }
    ]
  },
  {
    name: 'People & Body',
    slug: 'people_body',
    emojis: [
      { emoji: '👋', name: 'waving hand', slug: 'waving_hand' },
      { emoji: '🤚', name: 'raised back of hand', slug: 'raised_back_of_hand' },
      { emoji: '🖐️', name: 'hand with fingers splayed', slug: 'hand_with_fingers_splayed' },
      { emoji: '✋', name: 'raised hand', slug: 'raised_hand' },
      { emoji: '👌', name: 'OK hand', slug: 'ok_hand' },
      { emoji: '🤌', name: 'pinched fingers', slug: 'pinched_fingers' },
      { emoji: '✌️', name: 'victory hand', slug: 'victory_hand' },
      { emoji: '🤞', name: 'crossed fingers', slug: 'crossed_fingers' },
      { emoji: '🤟', name: 'love-you gesture', slug: 'love_you_gesture' },
      { emoji: '🤘', name: 'sign of the horns', slug: 'sign_of_the_horns' },
      { emoji: '🤙', name: 'call me hand', slug: 'call_me_hand' },
      { emoji: '👈', name: 'backhand index pointing left', slug: 'backhand_index_pointing_left' },
      { emoji: '👉', name: 'backhand index pointing right', slug: 'backhand_index_pointing_right' },
      { emoji: '👆', name: 'backhand index pointing up', slug: 'backhand_index_pointing_up' },
      { emoji: '👇', name: 'backhand index pointing down', slug: 'backhand_index_pointing_down' },
      { emoji: '👍', name: 'thumbs up', slug: 'thumbs_up' },
      { emoji: '👎', name: 'thumbs down', slug: 'thumbs_down' },
      { emoji: '✊', name: 'raised fist', slug: 'raised_fist' },
      { emoji: '👊', name: 'oncoming fist', slug: 'oncoming_fist' },
      { emoji: '👏', name: 'clapping hands', slug: 'clapping_hands' },
      { emoji: '🙌', name: 'raising hands', slug: 'raising_hands' },
      { emoji: '👐', name: 'open hands', slug: 'open_hands' },
      { emoji: '🤝', name: 'handshake', slug: 'handshake' },
      { emoji: '🙏', name: 'folded hands', slug: 'folded_hands' },
      { emoji: '💪', name: 'flexed biceps', slug: 'flexed_biceps' },
      { emoji: '👀', name: 'eyes', slug: 'eyes' },
      { emoji: '🧠', name: 'brain', slug: 'brain' },
      { emoji: '👤', name: 'bust in silhouette', slug: 'bust_in_silhouette' },
      { emoji: '👥', name: 'busts in silhouette', slug: 'busts_in_silhouette' },
      { emoji: '🧑‍💻', name: 'technologist', slug: 'technologist' }
    ]
  },
  {
    name: 'Animals & Nature',
    slug: 'animals_nature',
    emojis: [
      { emoji: '🐵', name: 'monkey face', slug: 'monkey_face' },
      { emoji: '🐶', name: 'dog face', slug: 'dog_face' },
      { emoji: '🐱', name: 'cat face', slug: 'cat_face' },
      { emoji: '🦊', name: 'fox', slug: 'fox' },
      { emoji: '🐻', name: 'bear', slug: 'bear' },
      { emoji: '🐼', name: 'panda', slug: 'panda' },
      { emoji: '🦁', name: 'lion', slug: 'lion' },
      { emoji: '🐯', name: 'tiger face', slug: 'tiger_face' },
      { emoji: '🦅', name: 'eagle', slug: 'eagle' },
      { emoji: '🦉', name: 'owl', slug: 'owl' },
      { emoji: '🌸', name: 'cherry blossom', slug: 'cherry_blossom' },
      { emoji: '🌹', name: 'rose', slug: 'rose' },
      { emoji: '🌻', name: 'sunflower', slug: 'sunflower' },
      { emoji: '🌲', name: 'evergreen tree', slug: 'evergreen_tree' },
      { emoji: '🌴', name: 'palm tree', slug: 'palm_tree' }
    ]
  },
  {
    name: 'Food & Drink',
    slug: 'food_drink',
    emojis: [
      { emoji: '🍇', name: 'grapes', slug: 'grapes' },
      { emoji: '🍉', name: 'watermelon', slug: 'watermelon' },
      { emoji: '🍊', name: 'tangerine', slug: 'tangerine' },
      { emoji: '🍋', name: 'lemon', slug: 'lemon' },
      { emoji: '🍌', name: 'banana', slug: 'banana' },
      { emoji: '🍍', name: 'pineapple', slug: 'pineapple' },
      { emoji: '🍎', name: 'red apple', slug: 'red_apple' },
      { emoji: '☕', name: 'hot beverage', slug: 'hot_beverage' },
      { emoji: '🍵', name: 'teacup without handle', slug: 'teacup_without_handle' },
      { emoji: '🍺', name: 'beer mug', slug: 'beer_mug' },
      { emoji: '🍕', name: 'pizza', slug: 'pizza' },
      { emoji: '🍔', name: 'hamburger', slug: 'hamburger' }
    ]
  },
  {
    name: 'Travel & Places',
    slug: 'travel_places',
    emojis: [
      { emoji: '🌍', name: 'globe showing Europe-Africa', slug: 'globe_europe_africa' },
      { emoji: '🌎', name: 'globe showing Americas', slug: 'globe_americas' },
      { emoji: '🌏', name: 'globe showing Asia-Australia', slug: 'globe_asia_australia' },
      { emoji: '🚗', name: 'automobile', slug: 'automobile' },
      { emoji: '✈️', name: 'airplane', slug: 'airplane' },
      { emoji: '🚀', name: 'rocket', slug: 'rocket' },
      { emoji: '🏢', name: 'office building', slug: 'office_building' },
      { emoji: '🏠', name: 'house', slug: 'house' }
    ]
  },
  {
    name: 'Activities',
    slug: 'activities',
    emojis: [
      { emoji: '🎃', name: 'jack-o-lantern', slug: 'jack_o_lantern' },
      { emoji: '🎄', name: 'Christmas tree', slug: 'christmas_tree' },
      { emoji: '🎆', name: 'fireworks', slug: 'fireworks' },
      { emoji: '⚽', name: 'soccer ball', slug: 'soccer_ball' },
      { emoji: '🏀', name: 'basketball', slug: 'basketball' },
      { emoji: '🎯', name: 'bullseye', slug: 'bullseye' },
      { emoji: '🏆', name: 'trophy', slug: 'trophy' },
      { emoji: '🥇', name: '1st place medal', slug: '1st_place_medal' }
    ]
  },
  {
    name: 'Objects',
    slug: 'objects',
    emojis: [
      { emoji: '👓', name: 'glasses', slug: 'glasses' },
      { emoji: '📱', name: 'mobile phone', slug: 'mobile_phone' },
      { emoji: '💻', name: 'laptop', slug: 'laptop' },
      { emoji: '⌨️', name: 'keyboard', slug: 'keyboard' },
      { emoji: '🖥️', name: 'desktop computer', slug: 'desktop_computer' },
      { emoji: '📷', name: 'camera', slug: 'camera' },
      { emoji: '📁', name: 'file folder', slug: 'file_folder' },
      { emoji: '📄', name: 'page facing up', slug: 'page_facing_up' },
      { emoji: '📅', name: 'calendar', slug: 'calendar' },
      { emoji: '📊', name: 'bar chart', slug: 'bar_chart' },
      { emoji: '📈', name: 'chart increasing', slug: 'chart_increasing' },
      { emoji: '📉', name: 'chart decreasing', slug: 'chart_decreasing' },
      { emoji: '📌', name: 'pushpin', slug: 'pushpin' },
      { emoji: '📎', name: 'paperclip', slug: 'paperclip' },
      { emoji: '🔒', name: 'locked', slug: 'locked' },
      { emoji: '🔑', name: 'key', slug: 'key' }
    ]
  },
  {
    name: 'Symbols',
    slug: 'symbols',
    emojis: [
      { emoji: '🏧', name: 'ATM sign', slug: 'atm_sign' },
      { emoji: '✅', name: 'check mark button', slug: 'check_mark_button' },
      { emoji: '✔️', name: 'check mark', slug: 'check_mark' },
      { emoji: '❌', name: 'cross mark', slug: 'cross_mark' },
      { emoji: '⚠️', name: 'warning', slug: 'warning' },
      { emoji: '⛔', name: 'no entry', slug: 'no_entry' },
      { emoji: '🚫', name: 'prohibited', slug: 'prohibited' },
      { emoji: '💯', name: 'hundred points', slug: 'hundred_points' },
      { emoji: '🔔', name: 'bell', slug: 'bell' },
      { emoji: '💬', name: 'speech balloon', slug: 'speech_balloon' }
    ]
  },
  {
    name: 'Flags',
    slug: 'flags',
    emojis: [
      { emoji: '🏁', name: 'chequered flag', slug: 'chequered_flag' },
      { emoji: '🚩', name: 'triangular flag', slug: 'triangular_flag' },
      { emoji: '🇮🇳', name: 'flag: India', slug: 'flag_india' },
      { emoji: '🇺🇸', name: 'flag: United States', slug: 'flag_united_states' },
      { emoji: '🇬🇧', name: 'flag: United Kingdom', slug: 'flag_united_kingdom' },
      { emoji: '🇪🇺', name: 'flag: European Union', slug: 'flag_european_union' }
    ]
  }
];

// Map group names to unified structure
export const CATEGORIZED_EMOJIS = emojiGroups.map((group) => {
  const matched = EMOJI_CATEGORIES.find(
    (c) => c.name.toLowerCase() === (group.name || '').toLowerCase()
  );
  return {
    id: matched ? matched.id : (group.slug || group.name.toLowerCase().replace(/[^a-z0-9]/g, '_')),
    name: group.name,
    icon: matched ? matched.icon : '✨',
    emojis: group.emojis.map((e) => ({
      emoji: e.emoji,
      name: e.name,
      slug: e.slug || e.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      group: group.name,
    })),
  };
});

// Flat list for high-speed searching
const ALL_EMOJIS = CATEGORIZED_EMOJIS.flatMap((cat) => cat.emojis);

/**
 * High-speed search by name or slug
 */
export const searchEmojis = (query) => {
  if (!query || !query.trim()) return [];
  const clean = query.trim().toLowerCase();
  return ALL_EMOJIS.filter(
    (e) =>
      e.name.toLowerCase().includes(clean) ||
      e.slug.includes(clean) ||
      e.emoji === clean
  ).slice(0, 120); // Return up to top 120 matches for smooth rendering
};

export default CATEGORIZED_EMOJIS;
