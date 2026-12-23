<?php

namespace App\Libraries;

/**
 * sanitize_html — port persis dari app/src/services/sanitize.rs (3 pass,
 * string ops murni, tanpa regex di Rust; di PHP dipakai regex setara).
 */
class Sanitize
{
    /** @var list<string> */
    private const STRIP_BLOCKS = [
        'script', 'style', 'iframe', 'noscript',
        'applet', 'frame', 'frameset', 'marquee',
    ];

    /** @var list<string> */
    private const EVENT_ATTRS = [
        'onload', 'onerror', 'onclick', 'ondblclick', 'onmousedown',
        'onmouseup', 'onmouseover', 'onmousemove', 'onmouseout',
        'onkeydown', 'onkeypress', 'onkeyup', 'onsubmit', 'onreset',
        'onchange', 'onfocus', 'onblur', 'onscroll', 'onwheel',
        'ontouchstart', 'ontouchmove', 'ontouchend', 'onunload',
        'onresize', 'onabort', 'onpageshow', 'onpagehide',
        'onpointerdown', 'onpointerup', 'onpointermove',
        'onpointerenter', 'onpointerleave', 'onpointercancel',
        'ondrag', 'ondragend', 'ondragenter', 'ondragleave',
        'ondragover', 'ondragstart', 'ondrop',
    ];

    public static function html(string $input): string
    {
        // Pass 1: buang blok berbahaya beserta isinya + tag self-closing/sisa.
        foreach (self::STRIP_BLOCKS as $tag) {
            $input = (string) preg_replace(
                '#<' . $tag . '\b[^>]*>.*?</' . $tag . '\s*>#is',
                '',
                $input
            );
            $input = (string) preg_replace('#<' . $tag . '\b[^>]*>#i', '', $input);
        }

        // Pass 2: buang event-handler attributes (double & single quoted).
        foreach (self::EVENT_ATTRS as $attr) {
            $input = (string) preg_replace('/\s+' . $attr . '\s*=\s*"[^"]*"/i', '', $input);
            $input = (string) preg_replace("/\s+" . $attr . "\s*=\s*'[^']*'/i", '', $input);
        }

        // Pass 3: netralkan protokol javascript: di href/src.
        $input = (string) preg_replace('/\bhref\s*=\s*"javascript:[^"]*"/i', 'href="#"', $input);
        $input = (string) preg_replace("/\bhref\s*=\s*'javascript:[^']*'/i", "href='#'", $input);
        $input = (string) preg_replace('/\bhref\s*=\s*javascript:[^\s>]+/i', 'href="#"', $input);
        $input = (string) preg_replace('/\bsrc\s*=\s*"javascript:[^"]*"/i', 'src="#"', $input);
        $input = (string) preg_replace("/\bsrc\s*=\s*'javascript:[^']*'/i", "src='#'", $input);
        $input = (string) preg_replace('/\bsrc\s*=\s*javascript:[^\s>]+/i', 'src="#"', $input);

        return $input;
    }
}
