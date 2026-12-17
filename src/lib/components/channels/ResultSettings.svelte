<script lang="ts">
  import { untrack } from 'svelte';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { createSchoolChannelProfile, isChannelOrb, type ChannelProfile } from '#lib/calculation/domain/channel-profile.js';
  import { channelSettingGroups, channelSettingValue, setChannelDraftValue, channelSettingDisabled,
    copyChannelSettingsText, CHANNEL_HOUSE_WARNING } from '#lib/presentation/option-settings.ts';
  import OptionGroup from '../OptionGroup.svelte';

  const session = getChartSession();
  let { open = $bindable(false), onClose }: { open?: boolean; onClose?: () => void } = $props();
  let draft = $state<ChannelProfile | null>(null);
  let activeHelp = $state('');
  let feedback = $state('');
  let invalid = $state(false);
  let copyEpoch = 0;
  $effect(() => () => { copyEpoch += 1; });
  $effect(() => {
    const response = session.response;
    const editing = open && Boolean(response);
    untrack(() => {
      draft = editing ? structuredClone(session.savedChannelProfile) : null;
      activeHelp = ''; feedback = ''; invalid = false; copyEpoch += 1;
    });
  });
  const groups = $derived(draft ? channelSettingGroups.map((group) => {
    const options = group.fields.map((field) => ({
      id: field.path.split('.').at(-1)!, label: field.label, help: field.help, kind: field.kind, startsBlock: field.startsBlock, indent: field.indent,
      value: channelSettingValue(draft!, field.path), disabled: channelSettingDisabled(draft!, field.path),
      invalid: field.kind === 'orb' && !isChannelOrb(channelSettingValue(draft!, field.path)),
      onChange: (value: boolean | number) => { if (draft) { setChannelDraftValue(draft, field.path, value); feedback = ''; invalid = false; } },
    }));
    return { ...group, toggle: options.find(({ id }) => id === 'enabled'), options: options.filter(({ id }) => id !== 'enabled') };
  }) : []);

  function save() {
    if (!draft) return;
    try { session.saveChannelProfile($state.snapshot(draft)); }
    catch { feedback = 'Укажите число от 0 до 15 с точностью до 0,1°.'; invalid = true; return; }
    close();
  }
  function close() { open = false; if (session.response) onClose?.(); }
  async function copy() {
    if (!session.response) return;
    const epoch = ++copyEpoch;
    const text = copyChannelSettingsText(session.savedChannelProfile, session.response.chart.houseSystem);
    try {
      await navigator.clipboard.writeText(text);
      if (epoch === copyEpoch) { feedback = 'Настройки скопированы.'; invalid = false; }
    } catch {
      if (epoch === copyEpoch) { feedback = 'Не удалось скопировать настройки.'; invalid = true; }
    }
  }
  function outside(event: MouseEvent) {
    if (!(event.target as Element)?.closest?.('.option-group-help, .option-group-popover')) activeHelp = '';
  }
</script>

<svelte:window onclick={outside} onkeydown={(event) => { if (event.key === 'Escape') activeHelp = ''; }} />

{#if session.response}
  <section id="result-settings" class="result-settings card--stellar" aria-label="Настройки расчёта" hidden={!open}>
    {#if draft}
      <header class="profile-heading">
        <h2 class="heading-2">Настройки расчёта</h2>
        <button type="button" class="secondary-button" aria-label="Закрыть настройки расчёта" onclick={close}>×</button>
      </header>
      {#if session.response.chart.houseSystem !== 'placidus'}<p class="profile-warning">{CHANNEL_HOUSE_WARNING}</p>{/if}
      <div class="settings-columns">
        {#each groups as group (group.id)}
          <OptionGroup id={group.id} title={group.title} toggle={group.toggle} options={group.options} bind:activeHelp />
        {/each}
      </div>
      <div class="profile-actions">
        <button type="button" class="secondary-button" onclick={() => { draft = createSchoolChannelProfile(); activeHelp = ''; feedback = ''; invalid = false; }}>Восстановить школьные настройки</button>
        <button type="button" class="secondary-button" onclick={copy}>Скопировать настройки</button>
        <button type="button" class="primary-button" onclick={save}>Сохранить</button>
        <p class="caption-medium">Изменения настроек вызывают пересчет каналов.</p>
      </div>
      {#if feedback}<p class:error={invalid} role="status">{feedback}</p>{/if}
    {/if}
  </section>
{/if}

<style>
  .result-settings { overflow: visible; }
  .result-settings::before { border-radius: inherit; }
  .profile-heading, .profile-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .profile-heading { justify-content: space-between; margin-bottom: 12px; }
  .profile-warning { color: var(--text-muted); margin-bottom: 16px; }
  .profile-actions { margin-top: 20px; }
  .profile-actions p { margin: 0; }
  .error { color: var(--status-error); }
</style>
