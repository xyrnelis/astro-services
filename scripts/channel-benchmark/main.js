import { mount } from 'svelte';
import Benchmark from './Benchmark.svelte';
import '../../src/lib/presentation/application-styles.js';

mount(Benchmark, {
  target: document.getElementById('benchmark'),
  props: { dataset: import.meta.env.CHANNEL_BENCHMARK_DATASET, bundleUrl: import.meta.url },
});
