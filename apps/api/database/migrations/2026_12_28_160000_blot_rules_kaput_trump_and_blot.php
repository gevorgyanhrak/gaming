<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Blot's rules text (owner, 2026-12-28): a kaput over a kaput takes the next number, a trump must be played even when
 * it can't beat the opponent's, and after a Quansh the deal's winners take blot. Only these remarks are replaced,
 * where they still stand as seeded, so an administrator's other edits stay.
 */
return new class extends Migration
{
    private const REMARKS = [
        'en' => [
            'Kaput — all eight tricks — outbids any number.' => 'Kaput — all eight tricks — outbids any number; over a kaput only another kaput with the next number (26, 27, …) may be bid.',
            'you must play a higher trump if you have one, otherwise any card.' => 'you must play a higher trump if you have one, otherwise any trump; with no trump, any card.',
            '(Blot, then Reblot) always score 20.' => '(Blot, then Reblot) score 20 for their holder\'s pair; after a Quansh the pair that wins the deal takes them.',
        ],
        'ru' => [
            'Капут — все восемь взяток — перебивает любое число.' => 'Капут — все восемь взяток — перебивает любое число; сверх капута можно заявить только капут со следующим числом (26, 27, …).',
            'нужно положить старший козырь, если он есть, иначе любую карту.' => 'нужно положить старший козырь, если он есть, иначе любой козырь; без козырей — любую карту.',
            '(Блот, затем Реблот) всегда дают 20.' => '(Блот, затем Реблот) дают 20 паре их владельца; после Куанша их забирает пара, выигравшая раздачу.',
        ],
        'hy' => [
            'Կապուտը՝ բոլոր ութ ձեռքը, գերազանցում է ցանկացած թիվ։' => 'Կապուտը՝ բոլոր ութ ձեռքը, գերազանցում է ցանկացած թիվ. կապուտից հետո կարելի է հայտարարել միայն կապուտ՝ հաջորդ թվով (26, 27, …)։',
            'պետք է ավելի բարձր կոզր գցել, եթե կա, հակառակ դեպքում՝ ցանկացած թուղթ։' => 'պետք է ավելի բարձր կոզր գցել, եթե կա, հակառակ դեպքում՝ ցանկացած կոզր. կոզր չունենալու դեպքում՝ ցանկացած թուղթ։',
            '(Բլոտ, ապա Ռեբլոտ) միշտ տալիս են 20։' => '(Բլոտ, ապա Ռեբլոտ) տալիս են 20 դրանք ունեցող զույգին. Քուանշի դեպքում դրանք ստանում է բաժանումը հաղթած զույգը։',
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
        foreach (self::REMARKS as $locale => $remarks) {
            if (is_string($updated[$locale] ?? null)) {
                $updated[$locale] = strtr($updated[$locale], $remarks);
            }
        }
        if ($updated !== $rules) {
            DB::table('games')->where('id', $game->id)->update(['rules' => json_encode($updated, JSON_UNESCAPED_UNICODE)]);
        }
    }

    public function down(): void {}
};
