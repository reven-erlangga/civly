<?php

namespace Tests\Unit;

use App\Libraries\MlpWeights;
use CodeIgniter\Test\CIUnitTestCase;

/** MLP: determinisme seed, softmax, kelas valid, train mengubah bobot. */
final class MlpTest extends CIUnitTestCase
{
    public function testColdStartDeterministic(): void
    {
        $a = MlpWeights::newRandom();
        $b = MlpWeights::newRandom();
        $this->assertSame($a->toArray(), $b->toArray());
    }

    public function testSoftmaxSumsToOne(): void
    {
        $this->assertEqualsWithDelta(1.0, array_sum(MlpWeights::softmax([1.0, 2.0, 3.0])), 1e-9);
    }

    public function testPredictValidClass(): void
    {
        [$probs, $cls] = MlpWeights::newRandom()->predict([1.0, 0.0, 0.5]);
        $this->assertContains($cls, [0, 1, 2]);
        $this->assertEqualsWithDelta(1.0, array_sum($probs), 1e-9);
    }

    public function testTrainChangesWeights(): void
    {
        $m      = MlpWeights::newRandom();
        $before = $m->toArray();
        $m->train([[1.0, 0.0, 0.0], [0.0, 0.0, 1.0]], [2, 0], 5, 0.1);
        $this->assertNotSame($before, $m->toArray());
    }
}
