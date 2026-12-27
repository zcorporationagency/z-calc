'use strict';

/**
 * Easter egg memory purge.
 * The command is only a trigger for this cinematic simulation; no shell command
 * is ever executed and no files are read or deleted.
 */
const base = require('./easter-egg');

const TRIGGER = 'rm -rf ~/memory';
const TITLE = 'loving you is losing game';
const ERROR_MEMORY = '/memory/she/why_i_still_love_you';
const OPENING_END_MS = 2_000;
// The deletion stream itself runs for a full 30 seconds after the opening.
const PURGE_DURATION_MS = 30_000;
const PURGE_END_MS = OPENING_END_MS + PURGE_DURATION_MS;
const STATUS_COMMAND_END_MS = PURGE_END_MS + 850;
const STATUS_OUTPUT_END_MS = STATUS_COMMAND_END_MS + 1_650;
const ERROR_COMMAND_END_MS = STATUS_OUTPUT_END_MS + 850;
const DURATION_MS = ERROR_COMMAND_END_MS + 3_000;
const LOG_INTERVAL_MS = 150;

// These are intentionally specific, human memories rather than filler counters.
// 199 records are cleared; the final record remains locked and is shown again
// by the automatically typed `cat error.log` command.
const SUCCESS_MEMORY_NAMES = [
  // The first encounter.
  'the_first_time_we_met',
  'first_eye_contact',
  'the_day_i_learned_her_name',
  'her_first_hello',
  'the_way_she_smiled_that_day',
  'the_first_time_she_laughed',
  'the_moment_i_wanted_to_know_her',
  'the_place_where_we_first_talked',
  'the_weather_during_our_first_meeting',
  'the_shy_pause_before_hello',
  'the_first_message_after_meeting',
  'the_first_time_she_said_my_name',
  'the_walk_after_our_first_conversation',
  'the_look_she_gave_before_leaving',
  'the_way_i_replayed_that_day',
  'the_first_reason_to_smile_again',
  'the_first_goodnight_message',
  'the_first_small_inside_joke',
  'the_first_time_time_felt_short',
  'the_beginning_i_never_planned',

  // The little details that stayed.
  'her_messy_hair_in_the_morning',
  'the_sleeves_she_always_pulled_down',
  'the_way_she_tucked_her_hair_behind_her_ear',
  'the_sound_of_her_laugh',
  'the_tiny_pause_before_she_answered',
  'her_favorite_word',
  'the_emoji_she_used_too_often',
  'the_way_she_pronounced_my_name',
  'her_tired_voice_after_a_long_day',
  'the_song_she_hummed_without_noticing',
  'the_way_she_looked_at_the_sky',
  'her_favorite_color',
  'the_drink_she_always_ordered',
  'the_story_she_told_twice',
  'the_smile_she_tried_to_hide',
  'the_way_she_said_take_care',
  'her_handwriting_on_a_note',
  'the_dimple_that_appeared_when_she_smiled',
  'the_way_she_laughed_at_bad_jokes',
  'the_small_things_i_noticed',

  // Messages, calls, and ordinary conversations.
  'good_morning_texts',
  'late_night_conversations',
  'the_typing_bubble_i_waited_for',
  'the_message_that_made_my_day',
  'the_voice_note_i_played_again',
  'the_random_photo_of_her_day',
  'the_question_she_always_asked',
  'the_long_paragraphs_after_midnight',
  'the_short_texts_that_meant_a_lot',
  'the_first_call_that_lasted_hours',
  'the_call_where_neither_of_us_spoke',
  'the_goodnight_when_i_was_not_ready',
  'the_screenshot_of_our_old_chat',
  'the_joke_only_we_understood',
  'the_way_she_replied_with_laughter',
  'the_messages_saved_without_reason',
  'the_conversation_that_fixed_a_bad_day',
  'the_song_link_without_explanation',
  'the_i_made_it_home_message',
  'the_last_seen_i_checked_too_often',

  // The routines that quietly became ours.
  'the_daily_check_ins',
  'the_same_time_online',
  'the_way_we_said_goodnight',
  'the_morning_walks_in_my_head',
  'the_days_i_waited_for_her_reply',
  'the_weekend_plans_we_made',
  'the_route_that_reminded_me_of_her',
  'the_corner_where_we_used_to_talk',
  'the_cafe_we_never_finished_exploring',
  'the_seat_i_saved_for_her',
  'the_small_updates_about_nothing',
  'the_weather_we_complained_about',
  'the_shared_playlist',
  'the_song_that_became_ours',
  'the_photos_of_ordinary_days',
  'the_silly_names_we_used',
  'the_random_check_if_she_was_okay',
  'the_habit_of_opening_our_chat',
  'the_time_difference_i_stayed_awake_for',
  'the_routine_that_started_with_her',

  // Moments that felt bigger than they looked.
  'the_day_she_trusted_me',
  'the_laugh_until_we_couldnt_breathe',
  'the_walk_that_took_the_long_way',
  'the_silence_that_felt_comfortable',
  'the_rain_we_waited_out_together',
  'the_small_surprise_that_mattered',
  'the_day_everything_felt_easy',
  'the_moment_she_said_be_careful',
  'the_first_photo_together',
  'the_picture_i_never_posted',
  'the_day_we_lost_track_of_time',
  'the_conversation_under_the_streetlight',
  'the_shared_earphones',
  'the_song_we_sang_wrong',
  'the_moment_she_forgot_to_be_guarded',
  'the_smile_before_she_waved',
  'the_day_i_wanted_to_pause',
  'the_plan_that_almost_happened',
  'the_memory_that_returns_in_the_rain',
  'the_evening_i_wish_would_repeat',

  // Futures that once sounded possible.
  'the_places_we_wanted_to_visit',
  'the_trip_we_kept_postponing',
  'the_home_we_described',
  'the_future_dinners_we_imagined',
  'the_names_we_joked_about',
  'the_promises_we_made_lightly',
  'the_someday_that_sounded_close',
  'the_plan_for_next_month',
  'the_movie_we_would_watch_together',
  'the_sunday_morning_we_imagined',
  'the_photos_we_wanted_to_take',
  'the_city_we_wanted_to_get_lost_in',
  'the_list_of_things_to_try',
  'the_small_life_we_described',
  'the_future_that_had_her_in_it',
  'the_message_that_said_one_day',
  'the_calendar_with_two_names',
  'the_ticket_search_we_never_finished',
  'the_place_i_saved_for_later',
  'the_version_of_me_who_believed',

  // The distance arrived quietly.
  'the_replies_that_became_shorter',
  'the_longer_gaps_between_messages',
  'the_conversations_i_started_alone',
  'the_online_status_without_a_message',
  'the_good_mornings_that_stopped',
  'the_goodnights_that_arrived_late',
  'the_call_we_kept_rescheduling',
  'the_plans_that_faded_quietly',
  'the_questions_she_no_longer_asked',
  'the_smile_that_did_not_reach_her_eyes',
  'the_days_i_did_not_know_what_to_say',
  'the_silence_after_i_said_i_missed_her',
  'the_way_we_became_strangers_slowly',
  'the_distance_inside_one_chat',
  'the_unsent_are_you_okay',
  'the_last_time_we_laughed_like_before',
  'the_messages_read_without_reply',
  'the_goodbye_hidden_in_ordinary_words',
  'the_feeling_that_something_changed',
  'the_space_between_what_we_were',

  // Things left unsaid.
  'the_apology_i_rehearsed',
  'the_words_i_could_not_send',
  'the_question_i_was_afraid_to_ask',
  'the_truth_i_kept_postponing',
  'the_i_miss_you_i_deleted',
  'the_paragraph_saved_as_a_draft',
  'the_call_i_never_made',
  'the_visit_i_kept_delaying',
  'the_things_i_should_have_said',
  'the_moment_i_wish_i_had_stayed',
  'the_times_i_pretended_i_was_fine',
  'the_reason_i_did_not_explain',
  'the_sorry_that_arrived_too_late',
  'the_thank_you_i_never_sent',
  'the_answer_i_never_gave',
  'the_last_message_i_rewrote',
  'the_conversation_i_replayed_at_night',
  'the_chance_i_thought_would_return',
  'the_version_of_the_story_i_keep_fixing',
  'the_what_if_that_has_no_answer',

  // Keepsakes that outlived the conversation.
  'the_photo_hidden_from_the_gallery',
  'the_ticket_with_a_faded_date',
  'the_receipt_from_that_afternoon',
  'the_note_folded_four_times',
  'the_song_still_in_my_playlist',
  'the_place_pinned_on_the_map',
  'the_draft_with_no_recipient',
  'the_old_chat_export',
  'the_voice_note_saved_too_long',
  'the_picture_that_blurred_at_the_edges',
  'the_gift_i_could_not_throw_away',
  'the_book_page_she_marked',
  'the_sweater_that_kept_her_smell',
  'the_calendar_reminder_i_never_removed',
  'the_screenshot_from_a_good_day',
  'the_location_i_stopped_passing',
  'the_small_object_on_my_desk',
  'the_date_i_still_remember',
  'the_notification_sound_i_recognized',
  'the_memory_hidden_in_a_song',

  // The last ordinary things before letting go.
  'the_last_conversation',
  'the_last_voice_note',
  'the_last_time_i_saw_her',
  'the_final_goodnight',
  'the_message_that_said_take_care',
  'the_goodbye_we_never_named',
  'the_day_i_stopped_waiting_at_the_door',
  'the_walk_home_after_goodbye',
  'the_empty_space_in_my_contacts',
  'the_chat_i_could_not_delete',
  'the_name_i_did_not_remove',
  'the_future_that_went_without_me',
  'the_person_i_could_not_keep',
  'the_story_without_an_ending',
  'the_days_after_she_left',
  'the_first_morning_without_a_message',
  'the_moment_i_understood_she_was_gone',
  'the_life_i_had_to_continue',
  'the_reason_i_started_this_purge',
];

const MEMORY_PATHS = [
  ...SUCCESS_MEMORY_NAMES.map((name) => `/memory/she/${name}`),
  ERROR_MEMORY,
];

const ANSI = Object.freeze({
  blackBackground: '\u001b[40m',
  white: '\u001b[97m',
  reset: '\u001b[0m',
});
// Legacy row metadata is ignored by renderRows; all output remains white.
const COLORS = Object.freeze({});

function isTrigger(input) {
  return typeof input === 'string' && /^rm\s+-rf\s+~\/memory$/.test(input.trim());
}

function clampDimension(value, fallback, minimum) {
  const number = Number(value);
  return Math.max(minimum, Math.floor(Number.isFinite(number) && number > 0 ? number : fallback));
}

function chunkText(value, width) {
  const text = String(value);
  const lines = [];
  for (let index = 0; index < text.length; index += width) lines.push(text.slice(index, index + width));
  return lines.length ? lines : [''];
}

function centerBlock(entries, width, height) {
  const expanded = [];
  for (const entry of entries) {
    const textLines = chunkText(entry.text, width);
    for (const text of textLines) expanded.push({ text, color: entry.color || null });
  }
  const rows = Array.from({ length: height }, () => ({ text: '', color: null }));
  const start = Math.max(0, Math.floor((height - expanded.length) / 2));
  expanded.slice(0, height).forEach((entry, index) => {
    const text = entry.text.slice(0, width);
    rows[start + index] = {
      text: `${' '.repeat(Math.max(0, Math.floor((width - text.length) / 2)))}${text}`.slice(0, width),
      color: entry.color,
    };
  });
  return rows;
}

function renderRows(rows, width, _color) {
  // Every line uses the same plain terminal white; no faded or accent colors.
  const plain = rows.map((row) => row.text.padEnd(width, ' ').slice(0, width));
  return plain.join('\n');
}

function centeredScreen(entries, width, height, color) {
  return renderRows(centerBlock(entries, width, height), width, color);
}

function typewriter(value, elapsedMs, intervalMs = 55) {
  const count = Math.max(0, Math.min(value.length, Math.floor(Math.max(0, elapsedMs) / intervalMs)));
  return value.slice(0, count);
}

function renderPurgeFrame(width, height, elapsedMs, color) {
  const progress = Math.max(0, elapsedMs - OPENING_END_MS);
  const processed = Math.min(MEMORY_PATHS.length, Math.floor(progress / LOG_INTERVAL_MS) + 1);
  const rows = Array.from({ length: height }, () => ({ text: '', color: null }));
  rows[0] = { text: 'MEMORY PURGE // Z-CALC'.slice(0, width), color: COLORS.cyan };
  rows[1] = {
    text: `DELETING ${String(processed).padStart(3, '0')} / ${MEMORY_PATHS.length}`.slice(0, width),
    color: COLORS.muted,
  };

  const firstVisibleRow = 2;
  const footerRow = height - 1;
  const visibleCapacity = Math.max(1, footerRow - firstVisibleRow);
  const firstVisible = Math.max(0, processed - visibleCapacity);
  const visible = MEMORY_PATHS.slice(firstVisible, processed);
  visible.forEach((path, index) => {
    const absoluteIndex = firstVisible + index;
    const success = absoluteIndex < SUCCESS_MEMORY_NAMES.length;
    const status = success ? (absoluteIndex % 4 === 0 ? '[REMOVED]' : absoluteIndex % 4 === 1 ? '[PURGED]' : absoluteIndex % 4 === 2 ? '[ERASED]' : '[CLEARED]') : '[LOCKED ]';
    const entry = `${status} ${path}`;
    rows[firstVisibleRow + index] = {
      text: entry.length > width ? entry.slice(0, width) : entry,
      color: success ? (absoluteIndex % 4 === 0 ? COLORS.green : COLORS.muted) : COLORS.red,
    };
  });
  rows[footerRow] = {
    text: processed >= MEMORY_PATHS.length ? 'PURGE COMPLETE' : 'PURGING MEMORIES...'.slice(0, width),
    color: processed >= MEMORY_PATHS.length ? COLORS.green : COLORS.yellow,
  };
  return renderRows(rows, width, color);
}

function renderFrame(columns = 80, rows = 24, elapsedMs = 0, options = {}) {
  const width = clampDimension(columns, 80, 20);
  const height = clampDimension(rows, 24, 8);
  const elapsed = Math.max(0, Number(elapsedMs) || 0);
  const color = options.color === true;

  if (elapsed < OPENING_END_MS) {
    const typed = elapsed < 300 ? '' : typewriter(TITLE, elapsed - 300, 62);
    return centeredScreen(typed ? [{ text: typed, color: COLORS.white }] : [], width, height, color);
  }

  if (elapsed < PURGE_END_MS) {
    return renderPurgeFrame(width, height, elapsed, color);
  }

  if (elapsed < STATUS_COMMAND_END_MS) {
    const command = typewriter('cat status.log', elapsed - PURGE_END_MS, 55);
    return centeredScreen([{ text: `${command}${command.length < 'cat status.log'.length ? '_' : ''}`, color: COLORS.white }], width, height, color);
  }

  if (elapsed < STATUS_OUTPUT_END_MS) {
    return centeredScreen([
      { text: 'cat status.log', color: COLORS.white },
      { text: '199 / 200 memories processed', color: COLORS.muted },
      { text: '99% Succeed', color: COLORS.green },
      { text: '1% Error', color: COLORS.red },
    ], width, height, color);
  }

  if (elapsed < ERROR_COMMAND_END_MS) {
    const command = typewriter('cat error.log', elapsed - STATUS_OUTPUT_END_MS, 55);
    return centeredScreen([{ text: `${command}${command.length < 'cat error.log'.length ? '_' : ''}`, color: COLORS.white }], width, height, color);
  }

  const errorElapsed = elapsed - ERROR_COMMAND_END_MS;
  const errorText = typewriter(ERROR_MEMORY, errorElapsed, 37);
  const entries = [
    { text: 'cat error.log', color: COLORS.white },
    { text: errorText, color: COLORS.red },
  ];
  return centeredScreen(entries, width, height, color);
}

function staticFallback() {
  return [
    TITLE,
    '',
    '[MEMORY PURGE] 200 memory records processed',
    '[REMOVED] 199 memories',
    '[LOCKED ] 1 memory',
    '',
    'cat status.log',
    '99% Succeed',
    '1% Error',
    '',
    'cat error.log',
    ERROR_MEMORY,
    '',
    'Easter egg hanya dianimasikan pada terminal interaktif.',
    'Simulasi selesai; tidak ada file yang dihapus.',
  ].join('\n');
}

function writeSafe(stream, value) {
  if (!stream || stream.destroyed || typeof stream.write !== 'function') return;
  try { stream.write(value); } catch { /* terminal may have closed */ }
}

function play(options = {}) {
  const stdin = options.stdin || process.stdin;
  const stdout = options.stdout || process.stdout;
  const color = options.color !== false;
  if (!stdin.isTTY || !stdout.isTTY) {
    writeSafe(stdout, `${staticFallback()}\n`);
    return Promise.resolve({ animated: false, reason: 'non-tty' });
  }

  const durationMs = Math.max(1, Number(options.durationMs) || DURATION_MS);
  const startedAt = Date.now();
  let completionTimer = null;
  let completed = false;

  const running = base.play({
    stdin,
    stdout,
    readlineInterface: options.readlineInterface || null,
    color,
    unicode: options.unicode !== false,
    intervalMs: options.intervalMs || 60,
    render: (columns, rows) => renderFrame(columns, rows, Date.now() - startedAt, { color }),
    colorize: (frame) => frame,
    onActiveChange: (stop) => {
      if (completionTimer) clearTimeout(completionTimer);
      completionTimer = null;
      if (typeof options.onActiveChange === 'function') options.onActiveChange(stop);
      if (typeof stop === 'function') {
        completionTimer = setTimeout(() => {
          completed = true;
          stop();
        }, durationMs);
      }
    },
  });

  return running.then((result) => {
    if (completionTimer) clearTimeout(completionTimer);
    return completed ? { ...result, reason: 'completed' } : result;
  });
}

module.exports = {
  TRIGGER,
  TITLE,
  ERROR_MEMORY,
  DURATION_MS,
  PURGE_DURATION_MS,
  PURGE_END_MS,
  SUCCESS_MEMORY_NAMES,
  MEMORY_PATHS,
  isTrigger,
  typewriter,
  renderFrame,
  staticFallback,
  play,
};
