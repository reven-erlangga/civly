<?php

namespace App\Libraries;

/**
 * MLP 3-4-3 untuk prediksi prioritas procurement — port persis dari
 * features/procurement/service.rs (MLPWeights): LCG seed 42, sigmoid,
 * softmax, train (50 epoch, lr 0.1 — dipanggil service), predict.
 * Bobot disimpan di Redis key "nn:weights" (JSON), arctan bila absen.
 */
class MlpWeights
{
    /** @var list<list<float>> 4x3 */
    public array $w1;
    /** @var list<float> 4 */
    public array $b1;
    /** @var list<list<float>> 3x4 */
    public array $w2;
    /** @var list<float> 3 */
    public array $b2;

    public const REDIS_KEY = 'nn:weights';

    public function __construct()
    {
        $this->w1 = array_fill(0, 4, array_fill(0, 3, 0.0));
        $this->b1 = array_fill(0, 4, 0.0);
        $this->w2 = array_fill(0, 3, array_fill(0, 4, 0.0));
        $this->b2 = array_fill(0, 3, 0.0);
    }

    public static function newRandom(): self
    {
        $m = new self();
        // LCG u64 persis Rust (wrapping), seed 42 — emulasi 16-bit limbs
        // agar tidak kena float-overflow PHP. Konstanta = MMIX Knuth.
        $mult = self::limbs(6364136223846793005);
        $incr = self::limbs(1442695040888963407);
        $seed = self::limbs(42);
        $randF = function () use (&$seed, $mult, $incr): float {
            $seed    = self::mulAdd($seed, $mult, $incr);
            $asFloat = ((($seed[3] * 65536.0 + $seed[2]) * 65536.0 + $seed[1]) * 65536.0 + $seed[0]) / 18446744073709551616.0;

            return $asFloat - 0.5;
        };
        for ($i = 0; $i < 4; $i++) {
            for ($j = 0; $j < 3; $j++) {
                $m->w1[$i][$j] = $randF();
            }
            $m->b1[$i] = $randF() * 0.1;
        }
        for ($i = 0; $i < 3; $i++) {
            for ($j = 0; $j < 4; $j++) {
                $m->w2[$i][$j] = $randF();
            }
            $m->b2[$i] = $randF() * 0.1;
        }

        return $m;
    }

    /** @return list<int> little-endian 16-bit limbs */
    private static function limbs(int $v): array
    {
        return [$v & 0xFFFF, ($v >> 16) & 0xFFFF, ($v >> 32) & 0xFFFF, ($v >> 48) & 0xFFFF];
    }

    /** @param list<int> $s LE limbs @return list<int> */
    private static function mulAdd(array $s, array $m, array $a): array
    {
        $out   = [0, 0, 0, 0];
        $carry = 0;
        for ($i = 0; $i < 4; $i++) {
            $acc = $a[$i] + $carry;
            for ($j = 0; $j <= $i; $j++) {
                $acc += $s[$j] * $m[$i - $j];
            }
            $out[$i] = $acc & 0xFFFF;
            $carry   = $acc >> 16;
        }

        return $out;
    }

    public static function sigmoid(float $x): float
    {
        return 1.0 / (1.0 + exp(-$x));
    }

    /** @param list<float> $z @return list<float> */
    public static function softmax(array $z): array
    {
        $max  = max($z);
        $exps = array_map(static fn ($x) => exp($x - $max), $z);
        $sum  = array_sum($exps);

        return array_map(static fn ($x) => $x / $sum, $exps);
    }

    /** @param array{float,float,float} $input @return array{list<float>, int} */
    public function predict(array $input): array
    {
        $h = array_fill(0, 4, 0.0);
        for ($i = 0; $i < 4; $i++) {
            $val = $this->b1[$i];
            for ($j = 0; $j < 3; $j++) {
                $val += $this->w1[$i][$j] * $input[$j];
            }
            $h[$i] = self::sigmoid($val);
        }
        $z2 = array_fill(0, 3, 0.0);
        for ($i = 0; $i < 3; $i++) {
            $val = $this->b2[$i];
            for ($j = 0; $j < 4; $j++) {
                $val += $this->w2[$i][$j] * $h[$j];
            }
            $z2[$i] = $val;
        }
        $probs  = self::softmax($z2);
        $maxIdx = 0;
        foreach ($probs as $idx => $p) {
            if ($p > $probs[$maxIdx]) {
                $maxIdx = $idx;
            }
        }

        return [$probs, $maxIdx];
    }

    /**
     * @param list<array{float,float,float}> $inputs
     * @param list<int> $targets
     */
    public function train(array $inputs, array $targets, int $epochs, float $lr): void
    {
        $n = count($inputs);
        for ($e = 0; $e < $epochs; $e++) {
            for ($s = 0; $s < $n; $s++) {
                $x = $inputs[$s];
                $t = $targets[$s];
                $h = array_fill(0, 4, 0.0);
                for ($i = 0; $i < 4; $i++) {
                    $val = $this->b1[$i];
                    for ($j = 0; $j < 3; $j++) {
                        $val += $this->w1[$i][$j] * $x[$j];
                    }
                    $h[$i] = self::sigmoid($val);
                }
                $z2 = array_fill(0, 3, 0.0);
                for ($i = 0; $i < 3; $i++) {
                    $val = $this->b2[$i];
                    for ($j = 0; $j < 4; $j++) {
                        $val += $this->w2[$i][$j] * $h[$j];
                    }
                    $z2[$i] = $val;
                }
                $probs = self::softmax($z2);
                $dz2   = [];
                for ($i = 0; $i < 3; $i++) {
                    $dz2[$i] = $probs[$i] - ($i === $t ? 1.0 : 0.0);
                }
                for ($i = 0; $i < 3; $i++) {
                    for ($j = 0; $j < 4; $j++) {
                        $this->w2[$i][$j] -= $lr * $dz2[$i] * $h[$j];
                    }
                    $this->b2[$i] -= $lr * $dz2[$i];
                }
                $dh = array_fill(0, 4, 0.0);
                for ($j = 0; $j < 4; $j++) {
                    for ($i = 0; $i < 3; $i++) {
                        $dh[$j] += $this->w2[$i][$j] * $dz2[$i];
                    }
                }
                for ($i = 0; $i < 4; $i++) {
                    $dz1 = $dh[$i] * $h[$i] * (1.0 - $h[$i]);
                    for ($j = 0; $j < 3; $j++) {
                        $this->w1[$i][$j] -= $lr * $dz1 * $x[$j];
                    }
                    $this->b1[$i] -= $lr * $dz1;
                }
            }
        }
    }

    public static function load(): self
    {
        $redis = RedisConn::client();
        if ($redis !== null) {
            try {
                $raw = $redis->get(self::REDIS_KEY);
                if ($raw !== null) {
                    $data = json_decode((string) $raw, true);
                    if (is_array($data) && isset($data['w1'], $data['b1'], $data['w2'], $data['b2'])) {
                        $m     = new self();
                        $m->w1 = $data['w1'];
                        $m->b1 = $data['b1'];
                        $m->w2 = $data['w2'];
                        $m->b2 = $data['b2'];

                        return $m;
                    }
                }
            } catch (\Throwable) {
            }
        }

        return self::newRandom();
    }

    public function save(): void
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return;
        }
        try {
            $redis->set(self::REDIS_KEY, json_encode([
                'w1' => $this->w1, 'b1' => $this->b1,
                'w2' => $this->w2, 'b2' => $this->b2,
            ]));
        } catch (\Throwable) {
        }
    }

    public function toArray(): array
    {
        return ['w1' => $this->w1, 'b1' => $this->b1, 'w2' => $this->w2, 'b2' => $this->b2];
    }
}
