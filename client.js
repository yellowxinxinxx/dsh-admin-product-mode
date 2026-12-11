window.__ModuleLoader__.load({
  id: 'dsh-admin-product-mode',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'admin-product-mode';
    const OPTIONS = [
      { id: 'full', label: 'full', hint: 'fullHint' },
      { id: 'patch', label: 'patch', hint: 'patchHint' },
      { id: 'visual', label: 'visual', hint: 'visualHint' },
      { id: 'review', label: 'review', hint: 'reviewHint' },
      { id: 'code', label: 'code', hint: 'codeHint' }
    ];
    const LABEL_KEYS = { full: 'full', patch: 'patch', visual: 'visual', review: 'review', code: 'code' };

    const zh = {
      chip: '产品模式',
      chipActivePrefix: '模式 · ',
      menuTitle: '产品模式',
      menuHint: '会应用到当前会话的后续消息',
      auto: '退出产品模式',
      autoHint: '清空本会话的模式，回到普通对话',
      full: '整套新建',
      fullHint: '多页原型，含最终演示与评审板',
      patch: '局部改造',
      patchHint: '改现有页面，含前后对比与评审板',
      visual: '只看视觉',
      visualHint: '只出页面效果，不展开产品文档',
      review: '只做评审',
      reviewHint: '检查页面与流程，不新建页面',
      code: '导出代码',
      codeHint: '先确认目标，再生成工程代码',
      footer: '会话级设置，发送后保持',
      updateCheck: '检查更新',
      updateChecking: '正在检查…',
      updateCurrent: '已是最新版本',
      updateAvailable: '有新版本 · 点击更新',
      updateApplying: '正在更新…（约 15 秒）',
      updateDone: '已更新，请重启 DSH 生效',
      updateFallback: '自动更新失败 · 点击复制安装地址',
      updateCopied: '已复制，去插件页粘贴',
      updateFailed: '检查失败',
      updateDismiss: '关闭提示',
      updateRestart: '立即重启 DeepSeek',
      updateRestarting: '正在重启…',
      updateRestartManual: '请手动重启 DSH 生效',
      updateNote: '更新会重启插件，装完请刷新页面',
      loading: '正在同步模式…',
      loadFailed: '模式状态同步失败，请刷新页面',
      saveFailed: '保存模式失败，请重试'
    };

    const en = {
      chip: 'Product mode',
      chipActivePrefix: 'Mode · ',
      menuTitle: 'Product mode',
      menuHint: 'Applies to later messages in this session',
      auto: 'Exit product mode',
      autoHint: 'Clear this session\u2019s mode and return to normal chat',
      full: 'Full build',
      fullHint: 'Multi-page prototype plus review board',
      patch: 'Patch',
      patchHint: 'Before/after comparison plus review board',
      visual: 'Visual only',
      visualHint: 'Preview the UI without product documents',
      review: 'Review only',
      reviewHint: 'Inspect pages and flows without creating one',
      code: 'Code',
      codeHint: 'Confirm the target before generating code',
      footer: 'Session-level; stays after sending',
      updateCheck: 'Check for updates',
      updateChecking: 'Checking…',
      updateCurrent: 'Already up to date',
      updateAvailable: 'New version · click to update',
      updateApplying: 'Updating… (about 15s)',
      updateDone: 'Updated — restart DSH to apply',
      updateFallback: 'Auto update failed · click to copy the install address',
      updateCopied: 'Copied — paste it in Plugins',
      updateFailed: 'Check failed',
      updateDismiss: 'Dismiss',
      updateRestart: 'Restart DeepSeek now',
      updateRestarting: 'Restarting…',
      updateRestartManual: 'Restart DSH manually to apply',
      updateNote: 'Updating restarts the plugin; refresh the page afterwards',
      loading: 'Syncing mode…',
      loadFailed: 'Could not load the mode; refresh the page',
      saveFailed: 'Could not save the mode; try again'
    };

    const CSS = `
      .apm-wrap{position:relative;display:inline-flex;align-items:center;min-width:0}
      .apm-chip{display:inline-flex;align-items:center;gap:5px;height:28px;max-width:220px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.12));border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary, #666);font:inherit;font-size:12px;line-height:1;white-space:nowrap;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
      .apm-chip:hover{background:var(--dsw-alias-bg-layer-2, rgba(0,0,0,.04));color:var(--dsw-alias-label-primary, #111)}
      .apm-chip[data-active="true"]{border-color:var(--dsw-alias-brand-primary, #1677ff);background:var(--dsw-alias-bg-layer-2, rgba(22,119,255,.08));color:var(--dsw-alias-brand-primary, #1677ff)}
      .apm-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #1677ff);outline-offset:2px}
      .apm-chip:disabled{opacity:.6;cursor:wait}
      .apm-label{overflow:hidden;text-overflow:ellipsis}
      .apm-chevron{width:10px;height:10px;flex:none;opacity:.7}
      .apm-menu{position:absolute;left:0;bottom:calc(100% + 8px);z-index:60;width:304px;max-width:calc(100vw - 24px);padding:6px;border:1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.1));border-radius:10px;background:var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #fff));box-shadow:0 12px 32px rgba(0,0,0,.16),0 2px 8px rgba(0,0,0,.06);color:var(--dsw-alias-label-primary, #111);font:inherit;box-sizing:border-box}
      .apm-head{display:flex;align-items:flex-start;gap:8px;padding:7px 9px 6px}
      .apm-head__text{display:block;flex:1;min-width:0}
      .apm-title{display:block;font-size:13px;font-weight:600;line-height:20px}
      .apm-hint{display:block;margin-top:1px;font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary, #666)}
      .apm-refresh{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.14));border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary, #666);cursor:pointer;transition:color .15s,border-color .15s}
      .apm-refresh:hover{color:var(--dsw-alias-label-primary, #111);border-color:var(--dsw-alias-border-l2, rgba(0,0,0,.24))}
      .apm-refresh:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #1677ff);outline-offset:2px}
      .apm-refresh:disabled{cursor:wait;opacity:.6}
      .apm-refresh[data-new="true"]{color:var(--dsw-alias-brand-primary, #1677ff);border-color:var(--dsw-alias-brand-primary, #1677ff)}
      .apm-refresh[data-state="checking"] .apm-refresh__icon,.apm-refresh[data-state="applying"] .apm-refresh__icon{animation:apm-spin 1s linear infinite}
      @keyframes apm-spin{to{transform:rotate(360deg)}}
      .apm-updnote{margin:0 9px 7px;padding:6px 8px;border-radius:7px;background:var(--dsw-alias-bg-layer-2, rgba(0,0,0,.04));font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary, #666)}
      .apm-updnote__row{display:flex;align-items:flex-start;gap:6px}
      .apm-updnote__text{flex:1;min-width:0}
      .apm-updnote__close{flex:none;width:16px;height:16px;margin:-1px -2px 0 0;padding:0;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-secondary, #888);font:inherit;font-size:13px;line-height:14px;text-align:center;cursor:pointer}
      .apm-updnote__close:hover{background:var(--dsw-alias-bg-layer-2, rgba(0,0,0,.08));color:var(--dsw-alias-label-primary, #111)}
      .apm-restart{display:block;width:100%;margin-top:6px;padding:5px 8px;border:0;border-radius:6px;background:var(--dsw-alias-brand-primary, #1677ff);color:#fff;font:inherit;font-size:11px;line-height:16px;font-weight:500;cursor:pointer}
      .apm-updnote__manual{margin-top:4px;color:var(--dsw-alias-label-secondary, #888)}
      .apm-updnote__err{color:var(--dsw-alias-state-error-primary, #cf1322)}
      .apm-updnote__spec{display:block;margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;line-height:15px;word-break:break-all;color:var(--dsw-alias-label-secondary, #666)}
      .apm-sep{height:1px;margin:4px 9px;background:var(--dsw-alias-border-l1, rgba(0,0,0,.1))}
      .apm-item{display:flex;align-items:flex-start;gap:9px;width:100%;padding:7px 9px;border:0;border-radius:7px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box}
      .apm-item:hover{background:var(--dsw-alias-bg-layer-2, rgba(0,0,0,.04))}
      .apm-item[aria-checked="true"]{background:var(--dsw-alias-bg-layer-2, rgba(22,119,255,.08))}
      .apm-item:disabled{opacity:.55;cursor:wait}
      .apm-item__body{display:flex;flex-direction:column;min-width:0;flex:1}
      .apm-item__name{font-size:12px;line-height:18px;font-weight:500}
      .apm-item[aria-checked="true"] .apm-item__name{color:var(--dsw-alias-brand-primary, #1677ff)}
      .apm-item__hint{margin-top:1px;font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary, #666)}
      .apm-check{width:14px;height:14px;margin-top:2px;flex:none;color:var(--dsw-alias-brand-primary, #1677ff);opacity:0}
      .apm-item[aria-checked="true"] .apm-check{opacity:1}
      .apm-foot{padding:7px 9px 4px;font-size:10px;line-height:16px;color:var(--dsw-alias-label-secondary, #888);border-top:1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.08));margin-top:4px}
      .apm-error{color:var(--dsw-alias-state-error-primary, #cf1322)}
      .apm-menu__scroll{max-height:min(360px, 55vh);overflow:auto}
    `;

    function Icon({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true, focusable: false
      },
        h('path', { d: 'M2.5 5.2h11M2.5 10.8h11' }),
        h('circle', { cx: '5.2', cy: '5.2', r: '1.5', fill: 'var(--dsw-alias-bg-overlay, #fff)', stroke: 'currentColor' }),
        h('circle', { cx: '10.8', cy: '10.8', r: '1.5', fill: 'var(--dsw-alias-bg-overlay, #fff)', stroke: 'currentColor' })
      );
    }

    function Chevron() {
      return h('svg', {
        width: 10, height: 10, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        className: 'apm-chevron'
      }, h('path', { d: 'm4 9.5 4-4 4 4' }));
    }

    function RefreshIcon() {
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        className: 'apm-refresh__icon'
      },
        h('path', { d: 'M13.2 8a5.2 5.2 0 1 1-1.5-3.7' }),
        h('path', { d: 'M13.2 2.9v3.6H9.6' })
      );
    }

    function DownloadIcon() {
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
        className: 'apm-refresh__icon'
      },
        h('path', { d: 'M8 2.6v7.2' }),
        h('path', { d: 'M4.9 6.9 8 10l3.1-3.1' }),
        h('path', { d: 'M3 12.8h10' })
      );
    }

    function Check() {
      return h('svg', {
        viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false, className: 'apm-check'
      }, h('path', { d: 'm3 8.5 3 3 7-7' }));
    }

    function ModeChip(props) {
      const { t, sessionId } = props;
      const [mode, setMode] = React.useState(null);
      const [loaded, setLoaded] = React.useState(false);
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [open, setOpen] = React.useState(false);
      const [update, setUpdate] = React.useState({ phase: 'idle', installed: null, latest: null, sha: null, spec: null, note: null, canRestart: false, restartReason: null });
      const wrapRef = React.useRef(null);

      React.useEffect(() => {
        if (!sessionId) return undefined;
        const controller = new AbortController();
        setLoaded(false);
        setError(null);
        fetch(`/dsh-admin-mode/state?sessionId=${encodeURIComponent(sessionId)}`, {
          credentials: 'same-origin',
          signal: controller.signal
        }).then(async (response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        }).then((data) => {
          if (!controller.signal.aborted) setMode(data.mode ?? null);
        }).catch(() => {
          if (!controller.signal.aborted) setError(t('loadFailed'));
        }).finally(() => {
          if (!controller.signal.aborted) setLoaded(true);
        });
        return () => controller.abort();
      }, [sessionId]);

      React.useEffect(() => {
        if (!open) return undefined;
        const closeOnPointer = (event) => {
          if (!wrapRef.current || !wrapRef.current.contains(event.target)) setOpen(false);
        };
        const closeOnKey = (event) => {
          if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('pointerdown', closeOnPointer, true);
        document.addEventListener('keydown', closeOnKey, true);
        return () => {
          document.removeEventListener('pointerdown', closeOnPointer, true);
          document.removeEventListener('keydown', closeOnKey, true);
        };
      }, [open]);

      if (!sessionId) return null;

      const choose = async (next) => {
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
          const response = await fetch('/dsh-admin-mode/state', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'content-type': 'application/json',
              'x-dsh-admin-mode': '1'
            },
            body: JSON.stringify({ sessionId, mode: next })
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          setMode(data.mode ?? null);
          setOpen(false);
        } catch {
          setError(t('saveFailed'));
        } finally {
          setBusy(false);
        }
      };

      const label = mode ? t('chipActivePrefix') + t(LABEL_KEYS[mode]) : t('chip');

      const checkUpdate = async () => {
        setUpdate((prev) => ({ ...prev, phase: 'checking', note: null }));
        try {
          const response = await fetch('/dsh-admin-mode/update-check', { credentials: 'same-origin' });
          const data = await response.json();
          if (!response.ok || !data.ok) throw new Error((data && data.error) || `HTTP ${response.status}`);
          setUpdate({
            phase: data.hasUpdate ? 'available' : 'current',
            installed: data.installed || null,
            latest: data.latest || null,
            sha: data.sha || null,
            spec: data.spec || null,
            note: null,
            canRestart: Boolean(data.canRestart),
            restartReason: data.restartReason || null
          });
        } catch (error) {
          setUpdate((prev) => ({ ...prev, phase: 'failed', note: String((error && error.message) || error) }));
        }
      };

      const runUpdate = async () => {
        setUpdate((prev) => ({ ...prev, phase: 'applying', note: null }));
        try {
          const response = await fetch('/dsh-admin-mode/update-apply', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', 'x-dsh-admin-mode': '1' },
            body: JSON.stringify({ sha: update.sha })
          });
          const data = await response.json();
          if (data.ok) {
            setUpdate((prev) => ({
              ...prev,
              phase: 'done',
              note: null,
              canRestart: Boolean(data.canRestart),
              restartReason: data.restartReason || null
            }));
            return;
          }
          setUpdate((prev) => ({
            ...prev,
            phase: 'fallback',
            note: data.detail || data.error || data.failedAt || '未知错误'
          }));
        } catch (error) {
          setUpdate((prev) => ({ ...prev, phase: 'fallback', note: String((error && error.message) || error) }));
        }
      };

      const copySpec = async () => {
        try {
          await navigator.clipboard.writeText(update.spec || '');
          setUpdate((prev) => ({ ...prev, phase: 'copied', note: null }));
        } catch {
          setUpdate((prev) => ({ ...prev, phase: 'fallback', note: '复制失败，请手动选中下面的地址' }));
        }
      };

      const dismissUpdate = () => {
        setUpdate({ phase: 'idle', installed: null, latest: null, sha: null, spec: null, note: null });
      };

      const onRestart = async () => {
        setUpdate((prev) => ({ ...prev, phase: 'restarting', note: null }));
        try {
          const response = await fetch('/dsh-admin-mode/restart', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', 'x-dsh-admin-mode': '1' },
            body: '{}'
          });
          const data = await response.json();
          if (!data || !data.ok) {
            setUpdate((prev) => ({
              ...prev,
              phase: 'done',
              canRestart: false,
              note: (data && data.reason) || 'restart-unavailable'
            }));
          }
        } catch {
          setUpdate((prev) => ({ ...prev, phase: 'done' }));
        }
      };

      const onUpdateClick = () => {
        if (update.phase === 'checking' || update.phase === 'applying') return;
        if (update.phase === 'available') {
          runUpdate();
          return;
        }
        if (update.phase === 'fallback') {
          copySpec();
          return;
        }
        if (update.phase === 'done' || update.phase === 'copied') return;
        checkUpdate();
      };

      let updateTitle = t('updateCheck');
      let updateStatus = null;
      if (update.phase === 'checking') {
        updateTitle = t('updateChecking');
        updateStatus = t('updateChecking');
      } else if (update.phase === 'current') {
        updateTitle = t('updateCurrent');
        updateStatus = update.installed ? `${t('updateCurrent')} v${update.installed}` : t('updateCurrent');
      } else if (update.phase === 'available') {
        updateTitle = t('updateAvailable');
        updateStatus = update.latest ? `${t('updateAvailable')} v${update.latest}` : t('updateAvailable');
      } else if (update.phase === 'applying') {
        updateTitle = t('updateApplying');
        updateStatus = t('updateApplying');
      } else if (update.phase === 'done') {
        updateTitle = t('updateDone');
        updateStatus = t('updateDone');
      } else if (update.phase === 'fallback') {
        updateTitle = t('updateFallback');
        updateStatus = t('updateFallback');
      } else if (update.phase === 'copied') {
        updateTitle = t('updateCopied');
        updateStatus = t('updateCopied');
      } else if (update.phase === 'restarting') {
        updateTitle = t('updateRestarting');
        updateStatus = t('updateRestarting');
      } else if (update.phase === 'failed') {
        updateTitle = t('updateFailed');
        updateStatus = `${t('updateFailed')}：${update.note || ''}`.trim();
      }

      return h(React.Fragment, null,
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h('div', { className: 'apm-wrap', ref: wrapRef },
          h('button', {
            type: 'button',
            className: 'apm-chip',
            'data-active': mode ? 'true' : undefined,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            'aria-label': t('menuTitle'),
            title: t('menuTitle'),
            disabled: busy,
            onClick: () => setOpen((value) => !value)
          },
            h(Icon),
            h('span', { className: 'apm-label' }, label),
            h(Chevron)
          ),
          open && h('div', { className: 'apm-menu', role: 'menu', 'aria-label': t('menuTitle') },
            h('div', { className: 'apm-head' },
              h('span', { className: 'apm-head__text' },
                h('span', { className: 'apm-title' }, t('menuTitle')),
                h('span', { className: 'apm-hint' }, t('menuHint'))
              ),
              h('button', {
                type: 'button',
                className: 'apm-refresh',
                'data-state': update.phase,
                'data-new': update.phase === 'available' ? 'true' : undefined,
                title: updateTitle,
                'aria-label': updateTitle,
                disabled: update.phase === 'checking' || update.phase === 'applying',
                onClick: onUpdateClick
              }, update.phase === 'available' ? h(DownloadIcon) : h(RefreshIcon))
            ),
            updateStatus
              ? h('div', { className: 'apm-updnote' + (update.phase === 'failed' ? ' apm-updnote__err' : '') },
                  h('div', { className: 'apm-updnote__row' },
                    h('span', { className: 'apm-updnote__text' }, updateStatus),
                    h('button', {
                      type: 'button',
                      className: 'apm-updnote__close',
                      title: t('updateDismiss'),
                      'aria-label': t('updateDismiss'),
                      onClick: dismissUpdate
                    }, '\u00d7')
                  ),
                  (update.phase === 'fallback' || update.phase === 'copied') && update.spec
                    ? h('code', { className: 'apm-updnote__spec' }, update.spec)
                    : null,
                  update.phase === 'done'
                    ? (update.canRestart
                        ? h('button', { type: 'button', className: 'apm-restart', onClick: onRestart }, t('updateRestart'))
                        : h('div', { className: 'apm-updnote__manual' }, t('updateRestartManual')))
                    : null
                )
              : null,
            h('div', { className: 'apm-menu__scroll' },
              OPTIONS.map((item) => h('button', {
                key: item.id,
                type: 'button',
                role: 'menuitemradio',
                'aria-checked': mode === item.id,
                className: 'apm-item',
                disabled: busy,
                onClick: () => choose(item.id)
              },
                h(Check),
                h('span', { className: 'apm-item__body' },
                  h('span', { className: 'apm-item__name' }, t(item.label)),
                  h('span', { className: 'apm-item__hint' }, t(item.hint))
                )
              )),
              h('div', { className: 'apm-sep' }),
              h('button', {
                key: 'auto',
                type: 'button',
                role: 'menuitemradio',
                'aria-checked': !mode,
                className: 'apm-item',
                disabled: busy,
                onClick: () => choose(null)
              },
                h(Check),
                h('span', { className: 'apm-item__body' },
                  h('span', { className: 'apm-item__name' }, t('auto')),
                  h('span', { className: 'apm-item__hint' }, t('autoHint'))
                )
              )
            ),
            error
              ? h('div', { className: 'apm-foot apm-error', role: 'alert' }, error)
              : h('div', { className: 'apm-foot' }, loaded ? t('footer') : t('loading'))
          )
        )
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const dispose = ctx.locale.register(NS, { zh, en });
          return () => dispose();
        }, 'admin-product-mode: locale');

        const t = ctx.locale.bind(NS);

        ctx.effect(() => ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'admin-product-mode',
          order: 31,
          label: () => t('chip')
        }, (props) => h(ModeChip, { ...props, t }))), 'admin-product-mode: composer chip');
      }
    };
  }
});
