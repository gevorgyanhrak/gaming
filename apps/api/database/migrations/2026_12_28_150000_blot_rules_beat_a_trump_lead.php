<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Blot's rules text: a trump lead must be beaten when possible (owner, 2026-12-28). Only that remark is replaced,
 * where it still stands as seeded, so an administrator's other edits stay.
 */
return new class extends Migration
{
    private const REMARKS = [
        'en' => [
            '(a trump lead with any trump)',
            '(when trumps are led, you must play a higher trump than the best one on the table if you have one, even over your partner\'s; otherwise any trump)',
        ],
        'ru' => [
            '(на козырь — любым козырем)',
            '(если ходят с козыря, нужно положить козырь старше лежащего на столе, если он есть, даже если взятку берёт партнёр; иначе любой козырь)',
        ],
        'hy' => [
            '(կոզրին՝ ցանկացած կոզրով)',
            '(եթե քայլել են կոզրով՝ պետք է սեղանի ամենաբարձր կոզրից ավելի բարձր կոզր գցել, եթե կա, նույնիսկ զուգընկերոջ կոզրի վրա, հակառակ դեպքում՝ ցանկացած կոզր)',
        ],
    ];

    public function up(): void
    {
        $game = DB::table('games')->where('slug', 'blot')->first(['id', 'rules']);
        $rules = $game === null ? null : json_decode((string) $game->rules, true);
        if (! is_array($rules)) {
            return;
        }
        $updated = $rules;
        foreach (self::REMARKS as $locale => [$old, $new]) {
            if (is_string($updated[$locale] ?? null)) {
                $updated[$locale] = str_replace($old, $new, $updated[$locale]);
            }
        }
        if ($updated !== $rules) {
            DB::table('games')->where('id', $game->id)->update(['rules' => json_encode($updated, JSON_UNESCAPED_UNICODE)]);
        }
    }

    public function down(): void {}
};
