<?php

use App\Platform\Settings\Settings;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Owner, 2026-12-29: the platform is now called Bisetka (table games). The name is an admin setting
 * (general.platform_name, default APP_NAME); only a stored earlier default is renamed, never an administrator's own.
 */
return new class extends Migration
{
    private const OLD = ['HayBet', 'Game Platform', 'Laravel', 'Nardi Club'];

    public function up(): void
    {
        $current = DB::table('platform_settings')->where('key', 'general.platform_name')->value('value');
        if ($current === null || ! in_array(json_decode($current, true), self::OLD, true)) {
            return;
        }
        DB::table('platform_settings')->where('key', 'general.platform_name')
            ->update(['value' => json_encode('Bisetka'), 'updated_at' => now()]);
        app(Settings::class)->flush();
    }

    public function down(): void
    {
        // The name stays an admin setting; nothing to undo automatically.
    }
};
