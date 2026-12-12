// 星落成烬扩展 —— 无名杀（琉璃版 5.5）自定义武将包
// 含：烬·姜维、烬·魏延、烬·诸葛亮、烬·刘备、烬·曹髦、烬·曹植 + 定制「星落成烬」专属特效引擎与仿曹髦烬火轨 UI

(function () {
	'use strict';

	// ============ 诊断与特效开关 ============
	var BZ_DIAG = false;
	var XLCJ_VFX = true; // 特效与专属 UI 总开关（置 false 可一键关闭）
	var BZ_LOG = (typeof process !== 'undefined' && process.env && process.env.NONAME_DIAG_LOG) || 'xlcj-diag.log';
	var BUILD = 'xlcj-v1.9.3';

	function bzMsg(s) {
		try {
			var p = _status && _status.event && _status.event.player;
			if (p && p.say) p.say(s);
			if (window.console && console.log) console.log('[XLCJ] ' + s);
		} catch (e) { }
	}
	function bzDiag(s) {
		if (!BZ_DIAG) return;
		bzMsg(s);
		try {
			var nodeRequire = (typeof require !== 'undefined') ? require : (window.nodeRequire || null);
			if (nodeRequire) {
				nodeRequire('fs').appendFileSync(BZ_LOG, new Date().toISOString() + ' ' + s + '\n');
			}
		} catch (e) { }
	}

	game.import('extension', function (lib, game, ui, get, ai, _status) {
		if (game && !game.bzDiag) game.bzDiag = bzDiag;
		if (game && !game.bzDiag2) game.bzDiag2 = bzDiag;
		if (lib && !lib.bzDiag2) lib.bzDiag2 = bzDiag;

		// =================================================================
		// 「星落成烬」专属定制特效引擎 + 仿曹髦竖向「烬火轨」UI
		// 全部挂载至 ui.window（对齐琉璃 5.5 documentZoom 坐标体系，兼容十周年UI/手杀ui）
		// =================================================================
		game.xlcjVfx = (function () {
			function getHost() {
				if (typeof ui != 'undefined' && ui && ui.window) return ui.window;
				return typeof document != 'undefined' ? document.body : null;
			}

			function ensureStyle() {
				if (!XLCJ_VFX || typeof document == 'undefined' || !document.head) return false;
				if (document.getElementById('xlcj-vfx-style')) return true;
				var css = [
					'#xlcj-vfx-root,#xlcj-ui-root{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;overflow:visible !important;transition:none !important;margin:0 !important;padding:0 !important;box-sizing:border-box !important;}',
					'#xlcj-ui-root{z-index:8800 !important;}',
					'#xlcj-vfx-root{z-index:99990 !important;}',
					'#xlcj-vfx-root *,#xlcj-ui-root *{box-sizing:border-box !important;}',
					'.xlcj-ember-p{position:absolute !important;border-radius:50% !important;pointer-events:none !important;z-index:99992 !important;transition:none !important;will-change:transform,opacity;animation:xlcjEmberFloat var(--dur,950ms) cubic-bezier(.16,.8,.3,1) forwards !important;}',
					'@keyframes xlcjEmberFloat{0%{transform:translate(0,0) scale(1.25);opacity:1;}70%{opacity:.88;}100%{transform:translate(var(--dx,0px),var(--dy,-82px)) scale(.2);opacity:0;}}',
					'.xlcj-pulse-ring{position:absolute !important;border-radius:50% !important;pointer-events:none !important;z-index:99991 !important;transition:none !important;transform:translate(-50%,-50%) scale(.2);animation:xlcjRingPop 640ms cubic-bezier(.16,.85,.35,1) forwards !important;}',
					'@keyframes xlcjRingPop{0%{transform:translate(-50%,-50%) scale(.22);opacity:.96;}100%{transform:translate(-50%,-50%) scale(2.05);opacity:0;}}',
					'.xlcj-banner{position:absolute !important;left:50% !important;top:20% !important;width:auto !important;height:auto !important;transform:translate(-50%,-50%);pointer-events:none !important;z-index:99995 !important;transition:none !important;min-width:340px !important;max-width:78vw !important;padding:12px 36px !important;border-radius:6px !important;text-align:center !important;color:#fff7e6 !important;font-family:"Microsoft YaHei","STKaiti","STSong",serif !important;letter-spacing:2px !important;box-shadow:0 8px 32px rgba(0,0,0,.7),inset 0 0 18px rgba(255,175,90,.3) !important;border-top:2px solid rgba(255,210,125,.9) !important;border-bottom:2px solid rgba(255,120,55,.9) !important;overflow:hidden !important;animation:xlcjBannerAnim 1900ms cubic-bezier(.2,.85,.25,1) forwards !important;}',
					'.xlcj-banner::after{content:"" !important;position:absolute !important;top:0 !important;left:-120%;width:70% !important;height:100% !important;background:linear-gradient(105deg,transparent,rgba(255,245,210,.48),transparent) !important;animation:xlcjShine 1200ms ease-out 180ms forwards !important;}',
					'.xlcj-banner-title{position:relative !important;font-size:24px !important;line-height:1.3 !important;font-weight:700 !important;color:#fff7e6 !important;text-shadow:0 0 12px rgba(255,140,40,.95),0 2px 4px rgba(0,0,0,.9) !important;}',
					'.xlcj-banner-sub{position:relative !important;margin-top:4px !important;font-size:13px !important;line-height:1.3 !important;color:#ffe0b2 !important;letter-spacing:1px !important;text-shadow:0 1px 3px rgba(0,0,0,.95) !important;}',
					'@keyframes xlcjBannerAnim{0%{opacity:0;transform:translate(-50%,-50%) scale(.82);}14%{opacity:1;transform:translate(-50%,-50%) scale(1.03);}22%{transform:translate(-50%,-50%) scale(1);}80%{opacity:1;transform:translate(-50%,-50%) scale(1);}100%{opacity:0;transform:translate(-50%,-56%) scale(.96);}}',
					'@keyframes xlcjShine{0%{left:-120%;}100%{left:150%;}}',
					'.xlcj-starfall-mask{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;z-index:99994 !important;transition:none !important;background:radial-gradient(circle at 50% 45%,rgba(255,95,30,.28),rgba(10,6,14,.78) 72%) !important;animation:xlcjMaskFade 2400ms ease forwards !important;}',
					'@keyframes xlcjMaskFade{0%{opacity:0;}15%{opacity:1;}78%{opacity:1;}100%{opacity:0;}}',
					'.xlcj-meteor{position:absolute !important;width:160px !important;height:3px !important;border-radius:999px !important;pointer-events:none !important;z-index:99995 !important;transition:none !important;background:linear-gradient(90deg,rgba(255,245,210,1),rgba(255,130,45,.8) 35%,transparent) !important;box-shadow:0 0 12px rgba(255,150,55,.95) !important;transform:rotate(-32deg);animation:xlcjMeteorDrop var(--mdur,900ms) linear var(--mdel,0ms) forwards !important;opacity:0;}',
					'@keyframes xlcjMeteorDrop{0%{opacity:0;transform:translate(160px,-140px) rotate(-32deg);}12%{opacity:1;}85%{opacity:.95;}100%{opacity:0;transform:translate(-460px,360px) rotate(-32deg);}}',
					'.xlcj-starfall-title{position:absolute !important;left:50% !important;top:44% !important;width:auto !important;height:auto !important;transform:translate(-50%,-50%);pointer-events:none !important;z-index:99996 !important;transition:none !important;text-align:center !important;font-family:"STKaiti","KaiTi","Microsoft YaHei",serif !important;animation:xlcjTitleBoom 2350ms cubic-bezier(.16,.88,.28,1) forwards !important;}',
					'.xlcj-starfall-main{position:relative !important;font-size:48px !important;line-height:1.2 !important;font-weight:900 !important;letter-spacing:10px !important;color:#ffd27d !important;text-shadow:0 0 18px rgba(255,105,35,.98),0 0 38px rgba(255,160,60,.85),0 4px 8px rgba(0,0,0,.95) !important;}',
					'.xlcj-starfall-sub{position:relative !important;margin-top:10px !important;font-size:17px !important;line-height:1.3 !important;letter-spacing:3px !important;color:#ffebd2 !important;text-shadow:0 0 10px rgba(255,120,40,.95),0 2px 4px #000 !important;}',
					'@keyframes xlcjTitleBoom{0%{opacity:0;transform:translate(-50%,-50%) scale(1.65);}16%{opacity:1;transform:translate(-50%,-50%) scale(.98);}24%{transform:translate(-50%,-50%) scale(1);}78%{opacity:1;transform:translate(-50%,-50%) scale(1.02);}100%{opacity:0;transform:translate(-50%,-54%) scale(1.12);}}',
					'.xlcj-lightning{position:absolute !important;width:7px !important;pointer-events:none !important;z-index:99996 !important;transition:none !important;transform:translateX(-50%);background:linear-gradient(180deg,rgba(200,235,255,.1),#e8f7ff 45%,#7dd3fc 85%,transparent) !important;box-shadow:0 0 18px #60a5fa,0 0 36px #a855f7 !important;animation:xlcjBolt 440ms ease-out forwards !important;}',
					'@keyframes xlcjBolt{0%{opacity:0;transform:translateX(-50%) scaleX(.4);}20%{opacity:1;transform:translateX(-50%) scaleX(1.8);}50%{opacity:.9;transform:translateX(-50%) scaleX(.8);}100%{opacity:0;transform:translateX(-50%) scaleX(2.4);}}',
					'.xlcj-seal-rune{position:absolute !important;width:116px !important;height:116px !important;border-radius:50% !important;pointer-events:none !important;z-index:99995 !important;transition:none !important;transform:translate(-50%,-50%);border:2px dashed rgba(125,211,252,.95) !important;box-shadow:0 0 22px rgba(56,189,248,.8),inset 0 0 18px rgba(56,189,248,.48) !important;display:flex !important;align-items:center !important;justify-content:center !important;color:#e0f2fe !important;font-size:28px !important;font-weight:700 !important;text-shadow:0 0 12px #38bdf8 !important;animation:xlcjSealSpin 980ms cubic-bezier(.18,.85,.32,1) forwards !important;}',
					'@keyframes xlcjSealSpin{0%{opacity:0;transform:translate(-50%,-50%) scale(1.55) rotate(-60deg);}25%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0deg);}80%{opacity:.92;transform:translate(-50%,-50%) scale(1.04) rotate(35deg);}100%{opacity:0;transform:translate(-50%,-50%) scale(.75) rotate(90deg);}}',
					'.xlcj-stars-row{position:absolute !important;width:auto !important;height:auto !important;display:flex !important;gap:7px !important;pointer-events:none !important;z-index:99995 !important;transition:none !important;transform:translate(-50%,-50%);animation:xlcjStarsFade 1350ms ease forwards !important;}',
					'.xlcj-star-dot{position:relative !important;width:12px !important;height:12px !important;border-radius:50% !important;background:radial-gradient(circle,#fffbeb,#f59e0b 65%,transparent) !important;box-shadow:0 0 10px #fbbf24 !important;}',
					'.xlcj-star-dot.off{background:radial-gradient(circle,#ffedd5,#ef4444 65%,transparent) !important;box-shadow:0 0 14px #ef4444 !important;animation:xlcjStarSnuff 950ms ease-out forwards !important;}',
					'@keyframes xlcjStarSnuff{0%{transform:scale(1.3);opacity:1;}40%{transform:scale(1.8) translateY(-6px);opacity:.9;}100%{transform:scale(.1) translateY(-28px);opacity:0;}}',
					'@keyframes xlcjStarsFade{0%{opacity:0;transform:translate(-50%,-35%);}18%{opacity:1;transform:translate(-50%,-50%);}78%{opacity:1;}100%{opacity:0;transform:translate(-50%,-65%);}}',
					'@keyframes xlcjShake{0%,100%{transform:translate(0,0);}25%{transform:translate(-4px,3px);}50%{transform:translate(4px,-3px);}75%{transform:translate(-3px,-2px);}}',
					'.xlcj-shaking{animation:xlcjShake 220ms ease-in-out !important;}',
					/* 可见角色外框光环（覆在十周年UI/手杀ui之上，不再被 z-index:-5 遮挡） */
					'.xlcj-aura-box{position:absolute !important;pointer-events:none !important;z-index:8790 !important;border-radius:10px !important;transition:box-shadow .35s ease,border-color .35s ease !important;background:transparent !important;}',
					'.xlcj-aura-box.mode-atk{border:2px solid rgba(255,140,55,.9) !important;box-shadow:0 0 16px rgba(255,90,25,.9),inset 0 0 14px rgba(255,175,65,.5) !important;}',
					'.xlcj-aura-box.mode-def{border:2px solid rgba(105,210,255,.9) !important;box-shadow:0 0 16px rgba(35,165,245,.9),inset 0 0 14px rgba(145,225,255,.45) !important;}',
					'.xlcj-aura-box.mode-both{border:2px solid rgba(255,215,120,.95) !important;box-shadow:0 0 22px rgba(255,125,40,.92),0 0 36px rgba(56,189,248,.72),inset 0 0 18px rgba(255,215,115,.55) !important;}',
					'.xlcj-aura-box.mode-rage{border:2px solid rgba(255,75,35,.96) !important;box-shadow:0 0 20px rgba(255,55,20,.95),inset 0 0 16px rgba(255,155,45,.55) !important;}',
					'.xlcj-aura-box.mode-cz-base{border:2px solid rgba(118,196,232,.78) !important;box-shadow:0 0 14px rgba(42,132,188,.72),inset 0 0 14px rgba(186,230,253,.35) !important;}',
					'.xlcj-aura-box.mode-cz-awake{border:2px solid rgba(236,196,120,.92) !important;box-shadow:0 0 18px rgba(34,126,184,.92),0 0 30px rgba(196,46,56,.68),inset 0 0 16px rgba(248,214,142,.48) !important;}',
					/* 烬·曹植 专属进场 / 9烬觉醒 / 技能特效（靛青水墨 × 寒雪白 × 红梅朱砂） */
					'.xlcj-cz-stage{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;z-index:99994 !important;overflow:hidden !important;transition:none !important;animation:xlcjCzStageFade var(--sdur,2750ms) ease forwards !important;}',
					'@keyframes xlcjCzStageFade{0%{opacity:0;}10%{opacity:1;}82%{opacity:1;}100%{opacity:0;}}',
					'.xlcj-cz-backdrop{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;background:radial-gradient(ellipse at 50% 48%,rgba(16,46,74,.42),rgba(8,14,24,.78) 76%) !important;}',
					'.xlcj-cz-backdrop.awaken{background:radial-gradient(ellipse at 50% 48%,rgba(140,32,42,.26),rgba(14,38,66,.74) 48%,rgba(6,8,14,.88) 84%) !important;}',
					'.xlcj-cz-scroll-wrap{position:absolute !important;left:50% !important;top:49% !important;width:min(82vw,860px) !important;aspect-ratio:1200/504 !important;transform:translate(-50%,-50%) !important;pointer-events:none !important;z-index:99995 !important;clip-path:inset(0 50% 0 50%);animation:xlcjCzScrollUnroll var(--sdur,2750ms) cubic-bezier(.18,.84,.28,1) forwards !important;}',
					'@keyframes xlcjCzScrollUnroll{0%{clip-path:inset(0 50% 0 50%);opacity:.25;transform:translate(-50%,-50%) scale(.94);}18%{clip-path:inset(0 0% 0 0%);opacity:1;transform:translate(-50%,-50%) scale(1);}84%{clip-path:inset(0 0% 0 0%);opacity:1;transform:translate(-50%,-50%) scale(1.01);}100%{clip-path:inset(0 8% 0 8%);opacity:0;transform:translate(-50%,-52%) scale(1.03);}}',
					'.xlcj-cz-scroll-img{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;object-fit:contain !important;filter:drop-shadow(0 12px 28px rgba(0,0,0,.68)) !important;}',
					'.xlcj-cz-cutout{position:absolute !important;left:50% !important;top:49% !important;height:min(66vh,460px) !important;width:auto !important;pointer-events:none !important;z-index:99996 !important;object-fit:contain !important;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 80%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 80%,transparent 100%);filter:drop-shadow(0 10px 24px rgba(6,22,40,.8)) !important;animation:xlcjCzCutoutIn var(--sdur,2750ms) cubic-bezier(.16,.84,.28,1) forwards !important;}',
					'.xlcj-cz-cutout.awaken{height:min(72vh,510px) !important;filter:drop-shadow(0 0 18px rgba(72,175,235,.55)) drop-shadow(0 12px 28px rgba(0,0,0,.85)) !important;}',
					'@keyframes xlcjCzCutoutIn{0%{opacity:0;transform:translate(-138%,-46%) scale(.9);}16%{opacity:1;transform:translate(-98%,-51%) scale(1);}82%{opacity:1;transform:translate(-94%,-52.5%) scale(1.02);}100%{opacity:0;transform:translate(-88%,-54%) scale(1.05);}}',
					'.xlcj-cz-title-box{position:absolute !important;left:50% !important;top:48% !important;transform:translate(6%,-50%) !important;pointer-events:none !important;z-index:99997 !important;text-align:left !important;font-family:"STKaiti","KaiTi","STXingkai","FangSong","Microsoft YaHei",serif !important;animation:xlcjCzTitleIn var(--sdur,2750ms) cubic-bezier(.18,.86,.3,1) forwards !important;}',
					'@keyframes xlcjCzTitleIn{0%{opacity:0;transform:translate(16%,-46%) scale(1.08);}22%{opacity:0;transform:translate(14%,-47%) scale(1.04);}34%{opacity:1;transform:translate(4%,-50%) scale(1);}84%{opacity:1;transform:translate(4%,-50%) scale(1);}100%{opacity:0;transform:translate(2%,-54%) scale(.98);}}',
					'.xlcj-cz-main-title{position:relative !important;font-size:clamp(30px,4.2vw,48px) !important;line-height:1.18 !important;font-weight:900 !important;letter-spacing:8px !important;color:#182436 !important;text-shadow:0 0 12px rgba(248,243,228,.95),0 2px 2px rgba(255,255,255,.78) !important;white-space:nowrap !important;}',
					'.xlcj-cz-main-title.awaken{color:#261318 !important;text-shadow:0 0 14px rgba(255,212,130,.95),0 0 26px rgba(198,46,56,.65),0 1px 0 rgba(255,248,230,.9) !important;}',
					'.xlcj-cz-sub-title{position:relative !important;margin-top:8px !important;font-size:clamp(14px,1.5vw,18px) !important;line-height:1.35 !important;font-weight:700 !important;letter-spacing:4px !important;color:#2c4a6b !important;text-shadow:0 1px 4px rgba(255,252,240,.92) !important;white-space:nowrap !important;}',
					'.xlcj-cz-sub-title.awaken{color:#8c232c !important;}',
					'.xlcj-cz-desc-line{position:relative !important;margin-top:6px !important;font-size:12px !important;letter-spacing:2px !important;color:#4f5d6b !important;white-space:nowrap !important;}',
					'.xlcj-cz-stamp{position:absolute !important;right:-46px !important;bottom:-10px !important;width:44px !important;height:44px !important;border:3px solid #b5242c !important;border-radius:4px !important;background:rgba(181,36,44,.12) !important;color:#b5242c !important;font-size:18px !important;font-weight:900 !important;line-height:1.02 !important;display:flex !important;align-items:center !important;justify-content:center !important;text-align:center !important;box-shadow:0 0 10px rgba(181,36,44,.4),inset 0 0 6px rgba(181,36,44,.28) !important;opacity:0;animation:xlcjCzStampPop 1900ms cubic-bezier(.2,.9,.26,1) 520ms forwards !important;}',
					'@keyframes xlcjCzStampPop{0%{opacity:0;transform:scale(2.5) rotate(-18deg);}16%{opacity:.96;transform:scale(.92) rotate(-7deg);}24%{opacity:1;transform:scale(1) rotate(-6deg);}88%{opacity:1;transform:scale(1) rotate(-6deg);}100%{opacity:0;transform:scale(.96) rotate(-6deg);}}',
					'.xlcj-cz-particle{position:absolute !important;pointer-events:none !important;z-index:99998 !important;object-fit:contain !important;will-change:transform,opacity;animation:xlcjCzDrift var(--pdur,2200ms) cubic-bezier(.22,.6,.36,1) var(--pdel,0ms) forwards !important;opacity:0;}',
					'@keyframes xlcjCzDrift{0%{opacity:0;transform:translate3d(0,0,0) rotate(var(--r0,0deg)) scale(var(--s0,.8));}14%{opacity:.96;}80%{opacity:.9;}100%{opacity:0;transform:translate3d(var(--dx,120px),var(--dy,220px),0) rotate(var(--r1,260deg)) rotateX(180deg) rotateY(140deg) scale(var(--s1,.6));}}',
					'.xlcj-cz-orb{position:absolute !important;border-radius:50% !important;pointer-events:none !important;z-index:99997 !important;will-change:transform,opacity;animation:xlcjCzOrbFly var(--odur,900ms) cubic-bezier(.32,.1,.22,1) var(--odel,0ms) forwards !important;opacity:0;}',
					'@keyframes xlcjCzOrbFly{0%{opacity:0;transform:translate(0,0) scale(.5);}18%{opacity:1;transform:translate(var(--mx,40px),var(--my,-55px)) scale(1.15);}85%{opacity:.95;}100%{opacity:0;transform:translate(var(--tx,220px),var(--ty,-140px)) scale(.25);}}',
					'.xlcj-cz-drink-glyph{position:absolute !important;pointer-events:none !important;z-index:99995 !important;font-family:"STKaiti","KaiTi","STXingkai",serif !important;font-size:32px !important;font-weight:900 !important;color:rgba(214,242,255,.92) !important;text-shadow:0 0 12px rgba(42,148,214,.95),0 0 22px rgba(18,52,92,.9),0 2px 4px rgba(0,0,0,.75) !important;transform:translate(-50%,-50%);animation:xlcjCzGlyphRise 920ms cubic-bezier(.16,.84,.3,1) forwards !important;}',
					'@keyframes xlcjCzGlyphRise{0%{opacity:0;transform:translate(-50%,-20%) scale(.68) rotate(-8deg);}22%{opacity:.98;transform:translate(-50%,-55%) scale(1.08) rotate(2deg);}75%{opacity:.82;transform:translate(-50%,-95%) scale(1) rotate(5deg);}100%{opacity:0;transform:translate(-50%,-135%) scale(.88) rotate(8deg);}}',
					'.xlcj-cz-slash-el{position:absolute !important;pointer-events:none !important;z-index:99996 !important;object-fit:contain !important;transform-origin:center center !important;animation:xlcjCzSlashAnim 640ms cubic-bezier(.14,.86,.26,1) forwards !important;}',
					'@keyframes xlcjCzSlashAnim{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--ang,0deg)) scale(.45,.25);}22%{opacity:1;transform:translate(-50%,-50%) rotate(var(--ang,0deg)) scale(1.08,1.02);}70%{opacity:.92;transform:translate(-50%,-50%) rotate(var(--ang,0deg)) scale(1.15,1.06);}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--ang,0deg)) scale(1.26,1.12);}}',
					'.xlcj-cz-fire-el{position:absolute !important;pointer-events:none !important;z-index:99996 !important;object-fit:contain !important;mix-blend-mode:screen !important;-webkit-mask-image:radial-gradient(circle,#000 36%,rgba(0,0,0,.72) 56%,transparent 72%);mask-image:radial-gradient(circle,#000 36%,rgba(0,0,0,.72) 56%,transparent 72%);transform-origin:center center !important;animation:xlcjCzFireBurst var(--fdur,980ms) cubic-bezier(.16,.84,.3,1) forwards !important;}',
					'@keyframes xlcjCzFireBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.28) rotate(-35deg);}24%{opacity:1;transform:translate(-50%,-50%) scale(1.06) rotate(22deg);}72%{opacity:.9;transform:translate(-50%,-50%) scale(1.2) rotate(72deg);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.42) rotate(118deg);}}',
					'.xlcj-cz-seal-wrap{position:absolute !important;pointer-events:none !important;z-index:99996 !important;width:136px !important;height:52px !important;transform:translate(-50%,-50%) rotate(-10deg) !important;display:flex !important;align-items:center !important;justify-content:center !important;background:linear-gradient(90deg,transparent,rgba(244,236,216,.92) 16%,rgba(244,236,216,.94) 84%,transparent) !important;border-top:1px solid rgba(36,64,96,.7) !important;border-bottom:1px solid rgba(36,64,96,.7) !important;box-shadow:0 4px 18px rgba(0,0,0,.6) !important;animation:xlcjCzSealAnim 1180ms cubic-bezier(.18,.88,.28,1) forwards !important;}',
					'@keyframes xlcjCzSealAnim{0%{opacity:0;transform:translate(-50%,-50%) rotate(-10deg) scaleX(.2);}18%{opacity:1;transform:translate(-50%,-50%) rotate(-10deg) scaleX(1.04);}26%{transform:translate(-50%,-50%) rotate(-10deg) scaleX(1);}82%{opacity:1;transform:translate(-50%,-50%) rotate(-10deg) scaleX(1);}100%{opacity:0;transform:translate(-50%,-56%) rotate(-10deg) scale(.92);}}',
					'.xlcj-cz-seal-stamp{padding:3px 10px !important;border:2.5px solid #b5242c !important;border-radius:3px !important;color:#b5242c !important;background:rgba(181,36,44,.1) !important;font-family:"STKaiti","KaiTi",serif !important;font-size:20px !important;font-weight:900 !important;letter-spacing:4px !important;box-shadow:0 0 10px rgba(181,36,44,.35) !important;animation:xlcjCzSealPop 1120ms cubic-bezier(.2,.9,.28,1) forwards !important;}',
					'@keyframes xlcjCzSealPop{0%{opacity:0;transform:scale(2.1) rotate(8deg);}26%{opacity:1;transform:scale(.95) rotate(-2deg);}36%{transform:scale(1) rotate(0deg);}100%{opacity:1;transform:scale(1) rotate(0deg);}}',
					'.xlcj-cz-fushi-card{position:absolute !important;pointer-events:none !important;z-index:99995 !important;width:92px !important;height:92px !important;object-fit:contain !important;filter:drop-shadow(0 0 14px rgba(125,211,252,.85)) drop-shadow(0 0 24px rgba(255,220,145,.65)) !important;animation:xlcjCzFushiAnim 1050ms cubic-bezier(.16,.84,.3,1) forwards !important;}',
					'@keyframes xlcjCzFushiAnim{0%{opacity:0;transform:translate(-50%,-20%) scale(.45) rotate(-14deg);}26%{opacity:1;transform:translate(-50%,-58%) scale(1.06) rotate(4deg);}76%{opacity:.95;transform:translate(-50%,-72%) scale(1) rotate(-2deg);}100%{opacity:0;transform:translate(-50%,-95%) scale(.86) rotate(6deg);}}',
					/* 仿曹髦专属竖向「烬火轨」+ 顶置紧凑牌匾（鼠标穿透，绝不遮挡技能按钮） */
					'.xlcj-hud{position:absolute !important;display:flex !important;align-items:stretch !important;pointer-events:none !important;z-index:8810 !important;transition:none !important;font-family:"Microsoft YaHei","STKaiti",serif !important;}',
					'.xlcj-hud-plaques{position:absolute !important;display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:3px !important;width:148px !important;padding:0 !important;pointer-events:none !important;z-index:8805 !important;transition:none !important;font-family:"Microsoft YaHei","STKaiti",serif !important;}',
					'.xlcj-plaque{position:relative !important;height:21px !important;line-height:19px !important;padding:0 3px !important;text-align:center !important;font-size:11px !important;font-weight:700 !important;letter-spacing:0.5px !important;color:#cbb89d !important;background:linear-gradient(180deg,rgba(48,38,30,.86),rgba(24,18,14,.9)) !important;border:1px solid rgba(155,122,78,.68) !important;border-radius:4px !important;box-shadow:inset 0 0 6px rgba(0,0,0,.65),0 1px 4px rgba(0,0,0,.5) !important;pointer-events:none !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;}',
					'.xlcj-plaque.full-row{grid-column:1 / -1 !important;}',
					'.xlcj-plaque.lit{color:#fff3cc !important;background:linear-gradient(180deg,rgba(125,52,18,.92),rgba(68,26,10,.94)) !important;border-color:#ffd27d !important;box-shadow:0 0 8px rgba(255,140,40,.72),inset 0 0 8px rgba(255,210,120,.35) !important;text-shadow:0 0 5px rgba(255,155,55,.9) !important;}',
					'.xlcj-plaque.stance-atk{color:#ffedd5 !important;background:linear-gradient(180deg,rgba(145,42,16,.94),rgba(78,20,10,.94)) !important;border-color:#ff9248 !important;box-shadow:0 0 8px rgba(255,95,30,.78) !important;}',
					'.xlcj-plaque.stance-def{color:#e0f2fe !important;background:linear-gradient(180deg,rgba(14,76,118,.94),rgba(10,38,68,.94)) !important;border-color:#7dd3fc !important;box-shadow:0 0 8px rgba(56,189,248,.78) !important;}',
					'.xlcj-plaque.stance-both{color:#fff7d6 !important;background:linear-gradient(135deg,rgba(145,48,16,.94),rgba(16,78,118,.94)) !important;border-color:#ffd27d !important;box-shadow:0 0 10px rgba(255,195,85,.82),0 0 14px rgba(56,189,248,.58) !important;}',
					'.xlcj-pillar{position:relative !important;width:20px !important;min-height:136px !important;border-radius:10px 10px 6px 6px !important;background:linear-gradient(180deg,#5e4322,#24170c 22%,#1a1109 85%,#4c3318) !important;border:2px solid #d4a656 !important;box-shadow:0 0 10px rgba(0,0,0,.75),inset 0 0 6px rgba(255,215,120,.35) !important;display:flex !important;flex-direction:column !important;align-items:center !important;padding:22px 0 6px 0 !important;pointer-events:auto !important;cursor:pointer !important;}',
					'.xlcj-pillar-badge{position:absolute !important;top:-4px !important;left:50% !important;transform:translateX(-50%) !important;width:22px !important;height:22px !important;line-height:18px !important;border-radius:50% !important;text-align:center !important;font-size:12px !important;font-weight:900 !important;color:#fff7d6 !important;background:radial-gradient(circle,#7c3a14,#2a1408) !important;border:2px solid #f6d07a !important;box-shadow:0 0 8px rgba(255,180,60,.85) !important;z-index:3 !important;}',
					'.xlcj-pillar-track{position:relative !important;width:8px !important;flex:1 !important;min-height:98px !important;border-radius:4px !important;background:rgba(12,6,4,.92) !important;border:1px solid rgba(212,166,86,.55) !important;overflow:hidden !important;}',
					'.xlcj-pillar-fill{position:absolute !important;left:0 !important;bottom:0 !important;width:100% !important;height:0%;border-radius:3px !important;background:linear-gradient(0deg,#e03100 0%,#ff7b00 50%,#ffe066 100%) !important;box-shadow:0 0 10px rgba(255,125,30,.95) !important;transition:height .4s ease !important;}',
					'.xlcj-pillar-tip{position:absolute !important;bottom:-4px !important;left:50% !important;transform:translateX(-50%) rotate(45deg) !important;width:10px !important;height:10px !important;background:#d4a656 !important;border:1px solid #fff0b8 !important;}',
				].join('\n');
				var st = document.createElement('style');
				st.id = 'xlcj-vfx-style';
				st.textContent = css;
				document.head.appendChild(st);
				return true;
			}

			function getLayer(id) {
				var host = getHost();
				if (!host) return null;
				var layer = document.getElementById(id);
				if (!layer) {
					layer = document.createElement('div');
					layer.id = id;
					host.appendChild(layer);
				} else if (layer.parentNode !== host) {
					host.appendChild(layer);
				}
				return layer;
			}

			function getRelRect(player) {
				var host = getHost();
				if (player && player.getBoundingClientRect && host && host.getBoundingClientRect) {
					var r = player.getBoundingClientRect();
					var hr = host.getBoundingClientRect();
					if (r && r.width > 0 && r.height > 0) {
						return {
							left: r.left - hr.left,
							top: r.top - hr.top,
							right: r.right - hr.left,
							bottom: r.bottom - hr.top,
							w: r.width,
							h: r.height,
							x: r.left - hr.left + r.width / 2,
							y: r.top - hr.top + r.height / 2,
							hostW: hr.width || window.innerWidth || 1280,
							hostH: hr.height || window.innerHeight || 720,
						};
					}
				}
				var hw = (host && host.offsetWidth) || window.innerWidth || 1280;
				var hh = (host && host.offsetHeight) || window.innerHeight || 720;
				return { left: hw / 2 - 60, top: hh / 2 - 80, right: hw / 2 + 60, bottom: hh / 2 + 80, w: 120, h: 160, x: hw / 2, y: hh / 2, hostW: hw, hostH: hh };
			}

			function spawnRing(cx, cy, size, borderCss, shadowCss) {
				var layer = getLayer('xlcj-vfx-root');
				if (!layer) return;
				var ring = document.createElement('div');
				ring.className = 'xlcj-pulse-ring';
				ring.style.left = cx + 'px';
				ring.style.top = cy + 'px';
				ring.style.width = size + 'px';
				ring.style.height = size + 'px';
				ring.style.border = borderCss;
				ring.style.boxShadow = shadowCss;
				layer.appendChild(ring);
				setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 680);
			}

			var czPreloaded = false;
			var czGlyphIdx = 0;
			function czImg(file) {
				var base = (typeof lib != 'undefined' && lib && lib.assetURL) ? lib.assetURL : '';
				return base + 'extension/星落成烬/' + file;
			}
			function preloadCzAssets() {
				if (czPreloaded || typeof Image == 'undefined') return;
				czPreloaded = true;
				var files = ['xlcj_cz_scroll.png', 'xlcj_cz_cutout.png', 'xlcj_cz_cutout2.png', 'xlcj_cz_slash.png', 'xlcj_cz_fire.png', 'xlcj_cz_petal.png', 'xlcj_cz_paper.png'];
				for (var i = 0; i < files.length; i++) {
					var im = new Image();
					im.src = czImg(files[i]);
				}
			}
			function spawnCzParticles(layer, cx, cy, spreadX, spreadY, count, mode) {
				if (!layer) return;
				var nowCount = layer.querySelectorAll('.xlcj-cz-particle').length;
				var budget = Math.max(0, 36 - nowCount);
				var n = Math.min(count || 8, budget);
				for (var i = 0; i < n; i++) {
					var usePaper = (mode == 'paper') ? true : (mode == 'petal' ? false : (i % 3 === 0));
					var img = document.createElement('img');
					img.className = 'xlcj-cz-particle';
					img.src = czImg(usePaper ? 'xlcj_cz_paper.png' : 'xlcj_cz_petal.png');
					var sz = usePaper ? (28 + Math.random() * 24) : (16 + Math.random() * 14);
					img.style.width = sz.toFixed(0) + 'px';
					img.style.height = sz.toFixed(0) + 'px';
					img.style.left = (cx + (Math.random() - 0.5) * spreadX).toFixed(0) + 'px';
					img.style.top = (cy + (Math.random() - 0.5) * spreadY).toFixed(0) + 'px';
					var dx = (mode == 'burst') ? ((Math.random() - 0.5) * 200) : ((Math.random() - 0.25) * 220);
					var dy = (mode == 'burst') ? (-40 - Math.random() * 130) : (110 + Math.random() * 220);
					var dur = (mode == 'burst' ? 950 : 1850) + Math.floor(Math.random() * 750);
					var del = (mode == 'burst') ? Math.floor(Math.random() * 120) : Math.floor(Math.random() * 680);
					img.style.setProperty('--dx', dx.toFixed(0) + 'px');
					img.style.setProperty('--dy', dy.toFixed(0) + 'px');
					img.style.setProperty('--r0', (Math.random() * 160 - 80).toFixed(0) + 'deg');
					img.style.setProperty('--r1', (Math.random() * 320 + 120).toFixed(0) + 'deg');
					img.style.setProperty('--s0', (0.75 + Math.random() * 0.4).toFixed(2));
					img.style.setProperty('--s1', (0.45 + Math.random() * 0.45).toFixed(2));
					img.style.setProperty('--pdur', dur + 'ms');
					img.style.setProperty('--pdel', del + 'ms');
					layer.appendChild(img);
					(function (el, t) {
						setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, t);
					})(img, dur + del + 120);
				}
			}

			return {
				ensureStyle: ensureStyle,
				getLayer: getLayer,
				getRelRect: getRelRect,

				// 1. 得「烬」余烬火星飞溅 + 脉冲环
				emberBurst: function (player, count) {
					try {
						if (!ensureStyle()) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(player);
						var n = Math.min(20, Math.max(8, (count || 1) * 7));
						spawnRing(pos.x, pos.y, Math.max(pos.w, 100), '2px solid rgba(255,170,70,.95)', '0 0 22px rgba(255,100,30,.9)');
						for (var i = 0; i < n; i++) {
							var p = document.createElement('div');
							p.className = 'xlcj-ember-p';
							var sz = 5 + Math.random() * 6;
							var sx = pos.x + (Math.random() - 0.5) * pos.w * 0.9;
							var sy = pos.y + (Math.random() - 0.5) * pos.h * 0.7;
							var dx = (Math.random() - 0.5) * 96;
							var dy = -48 - Math.random() * 88;
							var dur = 680 + Math.floor(Math.random() * 480);
							p.style.width = sz + 'px';
							p.style.height = sz + 'px';
							p.style.left = sx + 'px';
							p.style.top = sy + 'px';
							p.style.setProperty('--dx', dx.toFixed(0) + 'px');
							p.style.setProperty('--dy', dy.toFixed(0) + 'px');
							p.style.setProperty('--dur', dur + 'ms');
							var hot = Math.random() > 0.35;
							p.style.background = hot ? 'radial-gradient(circle,#fff9db,#ff922b 60%,#e8590c)' : 'radial-gradient(circle,#fff3bf,#ffd43b 65%,#f08c00)';
							p.style.boxShadow = hot ? '0 0 10px #ff6b2b' : '0 0 10px #ffd43b';
							layer.appendChild(p);
							(function (el, d) {
								setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, d + 90);
							})(p, dur);
						}
					} catch (e) { }
				},

				// 2. 里程碑 / 关键技能横幅（不阻塞交互）
				milestone: function (player, title, subtitle, theme) {
					try {
						if (!ensureStyle()) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var old = document.getElementById('xlcj-active-banner');
						if (old && old.parentNode) old.parentNode.removeChild(old);
						var el = document.createElement('div');
						el.id = 'xlcj-active-banner';
						el.className = 'xlcj-banner';
						if (theme == 'ice') {
							el.style.background = 'linear-gradient(90deg,rgba(12,26,48,.94),rgba(14,72,110,.96),rgba(12,26,48,.94))';
							el.style.borderTopColor = 'rgba(125,211,252,.95)';
							el.style.borderBottomColor = 'rgba(56,189,248,.95)';
						} else if (theme == 'purple') {
							el.style.background = 'linear-gradient(90deg,rgba(28,12,48,.94),rgba(78,28,120,.96),rgba(28,12,48,.94))';
							el.style.borderTopColor = 'rgba(216,180,254,.95)';
							el.style.borderBottomColor = 'rgba(168,85,247,.95)';
						} else {
							el.style.background = 'linear-gradient(90deg,rgba(36,12,8,.94),rgba(125,34,14,.96),rgba(36,12,8,.94))';
						}
						el.innerHTML = '<div class="xlcj-banner-title">' + title + '</div>' + (subtitle ? '<div class="xlcj-banner-sub">' + subtitle + '</div>' : '');
						layer.appendChild(el);
						setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1960);
					} catch (e) { }
				},

				// 3. 全屏「星落成烬」流星火雨 + 大字终极演出（9烬 / 九伐 / 焚栈）
				starfall: function (player, title, subtitle, theme) {
					try {
						if (!ensureStyle()) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var host = getHost();
						var w = (host && host.offsetWidth) || window.innerWidth || 1280;
						var h = (host && host.offsetHeight) || window.innerHeight || 720;
						var mask = document.createElement('div');
						mask.className = 'xlcj-starfall-mask';
						if (theme == 'both') {
							mask.style.background = 'radial-gradient(circle at 50% 45%,rgba(255,140,40,.3),rgba(16,46,74,.72) 45%,rgba(8,8,16,.84) 80%)';
						}
						layer.appendChild(mask);
						for (var i = 0; i < 16; i++) {
							var m = document.createElement('div');
							m.className = 'xlcj-meteor';
							m.style.left = (w * (0.2 + Math.random() * 0.85)).toFixed(0) + 'px';
							m.style.top = (h * (Math.random() * 0.55)).toFixed(0) + 'px';
							var mdur = 650 + Math.floor(Math.random() * 520);
							var mdel = Math.floor(Math.random() * 900);
							m.style.setProperty('--mdur', mdur + 'ms');
							m.style.setProperty('--mdel', mdel + 'ms');
							if (theme == 'both' && i % 2 === 1) {
								m.style.background = 'linear-gradient(90deg,rgba(224,242,254,1),rgba(56,189,248,.85) 38%,transparent)';
								m.style.boxShadow = '0 0 12px rgba(56,189,248,.95)';
							}
							layer.appendChild(m);
							(function (el, t) {
								setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, t);
							})(m, mdur + mdel + 120);
						}
						var box = document.createElement('div');
						box.className = 'xlcj-starfall-title';
						box.innerHTML = '<div class="xlcj-starfall-main">' + title + '</div>' + (subtitle ? '<div class="xlcj-starfall-sub">' + subtitle + '</div>' : '');
						layer.appendChild(box);
						setTimeout(function () {
							if (mask.parentNode) mask.parentNode.removeChild(mask);
							if (box.parentNode) box.parentNode.removeChild(box);
						}, 2480);
						if (player) this.emberBurst(player, 3);
					} catch (e) { }
				},

				// 4. 角色常驻光环（外框覆层 + 兼容 createHighLight）
				setAura: function (player, mode) {
					try {
						if (!XLCJ_VFX || !player) return;
						player._xlcjAuraMode = (mode && mode != 'none') ? mode : null;
						if (game.xlcjUi && game.xlcjUi.syncPlayer) {
							game.xlcjUi.syncPlayer(player);
						}
					} catch (e) { }
				},

				// 5. 雷火直伤打击特效（含轻微震屏）
				strike: function (source, target, nature) {
					try {
						if (!ensureStyle() || !target) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(target);
						if (nature == 'thunder') {
							var bolt = document.createElement('div');
							bolt.className = 'xlcj-lightning';
							bolt.style.left = pos.x + 'px';
							bolt.style.top = '0px';
							bolt.style.height = Math.max(120, pos.y + 30) + 'px';
							layer.appendChild(bolt);
							setTimeout(function () { if (bolt.parentNode) bolt.parentNode.removeChild(bolt); }, 480);
							spawnRing(pos.x, pos.y, 114, '3px solid rgba(125,211,252,.98)', '0 0 28px rgba(168,85,247,.95)');
						} else {
							spawnRing(pos.x, pos.y, 124, '3px solid rgba(255,120,40,.98)', '0 0 30px rgba(255,70,20,.95)');
							this.emberBurst(target, 2);
						}
						var arena = (typeof ui != 'undefined' && ui && ui.arena) ? ui.arena : document.querySelector('#arena');
						if (arena && !arena.classList.contains('xlcj-shaking')) {
							arena.classList.add('xlcj-shaking');
							setTimeout(function () { arena.classList.remove('xlcj-shaking'); }, 240);
						}
					} catch (e) { }
				},

				// 6. 奇门封技 / 八阵结界 / 镇远护盾特效
				seal: function (target, glyph, colorType) {
					try {
						if (!ensureStyle() || !target) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(target);
						var el = document.createElement('div');
						el.className = 'xlcj-seal-rune';
						el.style.left = pos.x + 'px';
						el.style.top = pos.y + 'px';
						if (colorType == 'gold') {
							el.style.borderColor = 'rgba(255,210,125,.95)';
							el.style.boxShadow = '0 0 24px rgba(255,165,50,.88),inset 0 0 18px rgba(255,140,40,.48)';
							el.style.color = '#fff3c4';
							el.style.textShadow = '0 0 12px #f59e0b';
						}
						el.textContent = glyph || '阵';
						layer.appendChild(el);
						setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1040);
					} catch (e) { }
				},

				// 7. 诸葛亮【禳星】七星灯熄灭特效
				extinguishStar: function (player, remainMaxHp) {
					try {
						if (!ensureStyle() || !player) return;
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(player);
						var row = document.createElement('div');
						row.className = 'xlcj-stars-row';
						row.style.left = pos.x + 'px';
						row.style.top = Math.max(28, pos.y - pos.h * 0.48) + 'px';
						var lit = Math.max(1, remainMaxHp || 4);
						for (var i = 0; i < lit; i++) {
							var d = document.createElement('div');
							d.className = 'xlcj-star-dot';
							row.appendChild(d);
						}
						var off = document.createElement('div');
						off.className = 'xlcj-star-dot off';
						row.appendChild(off);
						layer.appendChild(row);
						setTimeout(function () { if (row.parentNode) row.parentNode.removeChild(row); }, 1400);
					} catch (e) { }
				},

				// 8. 烬·曹植 进场演出（【醉墨·诗酒入局】：墨卷展开 + 全身破框滑入 + 朱砂落印 + 5笺10酒流光入牌堆）
				czIntro: function (player) {
					try {
						if (!ensureStyle()) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var host = getHost();
						var w = (host && host.offsetWidth) || window.innerWidth || 1280;
						var h = (host && host.offsetHeight) || window.innerHeight || 720;
						var stage = document.createElement('div');
						stage.className = 'xlcj-cz-stage';
						stage.style.setProperty('--sdur', '2750ms');
						stage.innerHTML = '<div class="xlcj-cz-backdrop"></div>';

						var sw = document.createElement('div');
						sw.className = 'xlcj-cz-scroll-wrap';
						sw.style.setProperty('--sdur', '2750ms');
						var si = document.createElement('img');
						si.className = 'xlcj-cz-scroll-img';
						si.src = czImg('xlcj_cz_scroll.png');
						sw.appendChild(si);
						stage.appendChild(sw);

						var cut = document.createElement('img');
						cut.className = 'xlcj-cz-cutout';
						cut.style.setProperty('--sdur', '2750ms');
						cut.src = czImg('xlcj_cz_cutout.png');
						stage.appendChild(cut);

						var tb = document.createElement('div');
						tb.className = 'xlcj-cz-title-box';
						tb.style.setProperty('--sdur', '2750ms');
						tb.innerHTML = '<div class="xlcj-cz-main-title">烬 · 曹植</div>'
							+ '<div class="xlcj-cz-sub-title">落梅孤骨 · 醉墨成诗</div>'
							+ '<div class="xlcj-cz-desc-line">五卷素笺 · 十斛清醪入局</div>'
							+ '<div class="xlcj-cz-stamp">烬</div>';
						stage.appendChild(tb);
						layer.appendChild(stage);

						// 漫天红梅与飞笺飘落
						spawnCzParticles(layer, w * 0.52, h * 0.14, w * 0.85, h * 0.24, 18, 'mix');

						// 5 道素笺微光 + 10 点青玉酒光从袖口汇向牌堆计数区
						var pileEl = document.querySelector('#cardPileNumber,.cardPileNumber,.card-pile-number') || null;
						var destX = w * 0.88;
						var destY = h * 0.14;
						if (pileEl && pileEl.getBoundingClientRect && host && host.getBoundingClientRect) {
							var pr = pileEl.getBoundingClientRect();
							var hr = host.getBoundingClientRect();
							if (pr.width > 0) {
								destX = pr.left - hr.left + pr.width / 2;
								destY = pr.top - hr.top + pr.height / 2;
							}
						}
						var origX = w * 0.38;
						var origY = h * 0.44;
						for (var k = 0; k < 15; k++) {
							var isJian = k < 5;
							var orb = document.createElement('div');
							orb.className = 'xlcj-cz-orb';
							var osz = isJian ? 10 : 7;
							orb.style.width = osz + 'px';
							orb.style.height = osz + 'px';
							var ox = origX + (Math.random() - 0.5) * 90;
							var oy = origY + (Math.random() - 0.5) * 70;
							orb.style.left = ox.toFixed(0) + 'px';
							orb.style.top = oy.toFixed(0) + 'px';
							orb.style.background = isJian
								? 'radial-gradient(circle,#fffbeb,#f6d38b 62%,#d97706)'
								: 'radial-gradient(circle,#e0f2fe,#38bdf8 62%,#0369a1)';
							orb.style.boxShadow = isJian
								? '0 0 12px rgba(251,191,36,.95),0 0 22px rgba(245,158,11,.6)'
								: '0 0 10px rgba(56,189,248,.95),0 0 18px rgba(14,165,233,.6)';
							var tx = destX - ox + (Math.random() - 0.5) * 26;
							var ty = destY - oy + (Math.random() - 0.5) * 22;
							orb.style.setProperty('--mx', (tx * 0.38 + (Math.random() - 0.5) * 90).toFixed(0) + 'px');
							orb.style.setProperty('--my', (ty * 0.35 - 50 - Math.random() * 60).toFixed(0) + 'px');
							orb.style.setProperty('--tx', tx.toFixed(0) + 'px');
							orb.style.setProperty('--ty', ty.toFixed(0) + 'px');
							var odur = 820 + Math.floor(Math.random() * 280);
							var odel = 950 + k * 42;
							orb.style.setProperty('--odur', odur + 'ms');
							orb.style.setProperty('--odel', odel + 'ms');
							layer.appendChild(orb);
							(function (el, t) {
								setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, t);
							})(orb, odur + odel + 120);
						}

						setTimeout(function () { if (stage.parentNode) stage.parentNode.removeChild(stage); }, 2840);
					} catch (e) { }
				},

				// 9. 烬·曹植 9 烬觉醒演出（【七步成烬 · 作笺】：半身大特写 + 墨卷 + 靛青朱砂诗火 + 水墨横扫 + 满屏梅笺）
				czAwaken: function (player) {
					try {
						if (!ensureStyle()) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var host = getHost();
						var w = (host && host.offsetWidth) || window.innerWidth || 1280;
						var h = (host && host.offsetHeight) || window.innerHeight || 720;

						var stage = document.createElement('div');
						stage.className = 'xlcj-cz-stage';
						stage.style.setProperty('--sdur', '3100ms');
						stage.innerHTML = '<div class="xlcj-cz-backdrop awaken"></div>';

						// 底层靛青朱砂双色诗火环旋转扩散
						var fire = document.createElement('img');
						fire.className = 'xlcj-cz-fire-el';
						fire.src = czImg('xlcj_cz_fire.png');
						var fsz = Math.min(w, h) * 0.88;
						fire.style.width = fsz.toFixed(0) + 'px';
						fire.style.height = fsz.toFixed(0) + 'px';
						fire.style.left = (w * 0.42).toFixed(0) + 'px';
						fire.style.top = (h * 0.5).toFixed(0) + 'px';
						fire.style.setProperty('--fdur', '2800ms');
						stage.appendChild(fire);

						var sw = document.createElement('div');
						sw.className = 'xlcj-cz-scroll-wrap';
						sw.style.setProperty('--sdur', '3100ms');
						var si = document.createElement('img');
						si.className = 'xlcj-cz-scroll-img';
						si.src = czImg('xlcj_cz_scroll.png');
						sw.appendChild(si);
						stage.appendChild(sw);

						// 半身执笔大特写破框滑入
						var cut2 = document.createElement('img');
						cut2.className = 'xlcj-cz-cutout awaken';
						cut2.style.setProperty('--sdur', '3100ms');
						cut2.src = czImg('xlcj_cz_cutout2.png');
						stage.appendChild(cut2);

						// 水墨弧锋横掠过卷面
						var sl = document.createElement('img');
						sl.className = 'xlcj-cz-slash-el';
						sl.src = czImg('xlcj_cz_slash.png');
						sl.style.left = (w * 0.58).toFixed(0) + 'px';
						sl.style.top = (h * 0.49).toFixed(0) + 'px';
						sl.style.width = Math.min(w * 0.65, 680).toFixed(0) + 'px';
						sl.style.setProperty('--ang', '-10deg');
						sl.style.animationDelay = '380ms';
						stage.appendChild(sl);

						var tb = document.createElement('div');
						tb.className = 'xlcj-cz-title-box';
						tb.style.setProperty('--sdur', '3100ms');
						tb.innerHTML = '<div class="xlcj-cz-main-title awaken">七步成烬</div>'
							+ '<div class="xlcj-cz-sub-title awaken">九烬圆满 · 解锁【作笺】</div>'
							+ '<div class="xlcj-cz-desc-line">挥毫落纸 · 赋诗讨逆 · 回1血摸2牌</div>'
							+ '<div class="xlcj-cz-stamp">作笺</div>';
						stage.appendChild(tb);
						layer.appendChild(stage);

						spawnCzParticles(layer, w * 0.5, h * 0.14, w * 0.92, h * 0.28, 26, 'mix');
						if (player) this.emberBurst(player, 2);
						setTimeout(function () { if (stage.parentNode) stage.parentNode.removeChild(stage); }, 3200);
					} catch (e) { }
				},

				// 10. 烬·曹植 【酒诗】饮酒墨纹涟漪 + 诗字飘升（内置节流防连饮刷屏）
				czDrink: function (player) {
					try {
						if (!ensureStyle() || !player) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(player);
						spawnRing(pos.x, pos.y, Math.max(pos.w, 108), '2px solid rgba(92,188,236,.92)', '0 0 20px rgba(32,126,188,.85)');
						var activeGlyphs = layer.querySelectorAll('.xlcj-cz-drink-glyph');
						if (activeGlyphs.length < 6) {
							var words = ['诗', '酒', '醉', '梅', '墨', '雪'];
							var g = document.createElement('div');
							g.className = 'xlcj-cz-drink-glyph';
							g.textContent = words[(czGlyphIdx++) % words.length];
							g.style.left = (pos.x + (Math.random() - 0.5) * pos.w * 0.55).toFixed(0) + 'px';
							g.style.top = (pos.y - pos.h * 0.1 + (Math.random() - 0.5) * pos.h * 0.25).toFixed(0) + 'px';
							layer.appendChild(g);
							setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 960);
						}
						spawnCzParticles(layer, pos.x, pos.y, pos.w * 0.85, pos.h * 0.5, 3, 'mix');
					} catch (e) { }
				},

				// 11. 烬·曹植 【酒诗·以诗催锋】水墨弧斩（tier=1 霜墨锋，tier=2 强中叠朱砂红锋+碎梅）
				czSlash: function (source, target, tier) {
					try {
						if (!ensureStyle() || !target) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var tp = getRelRect(target);
						var ang = -22;
						if (source && source != target) {
							var sp = getRelRect(source);
							ang = Math.atan2(tp.y - sp.y, tp.x - sp.x) * 180 / Math.PI;
						}
						var sl = document.createElement('img');
						sl.className = 'xlcj-cz-slash-el';
						sl.src = czImg('xlcj_cz_slash.png');
						var sw = Math.max(tp.w * 1.9, 230);
						sl.style.width = sw.toFixed(0) + 'px';
						sl.style.left = tp.x.toFixed(0) + 'px';
						sl.style.top = tp.y.toFixed(0) + 'px';
						sl.style.setProperty('--ang', ang.toFixed(1) + 'deg');
						if (tier >= 2) {
							sl.style.filter = 'drop-shadow(0 0 12px rgba(210,48,62,.95)) drop-shadow(0 0 24px rgba(56,189,248,.85))';
							spawnRing(tp.x, tp.y, Math.max(tp.w, 118), '2.5px solid rgba(220,56,68,.95)', '0 0 24px rgba(196,42,58,.9)');
							spawnCzParticles(layer, tp.x, tp.y, tp.w * 0.8, tp.h * 0.6, 8, 'petal');
						} else {
							sl.style.filter = 'drop-shadow(0 0 10px rgba(96,192,240,.92))';
							spawnRing(tp.x, tp.y, Math.max(tp.w, 108), '2px solid rgba(125,211,252,.92)', '0 0 18px rgba(56,189,248,.8)');
							spawnCzParticles(layer, tp.x, tp.y, tp.w * 0.6, tp.h * 0.5, 4, 'petal');
						}
						layer.appendChild(sl);
						setTimeout(function () { if (sl.parentNode) sl.parentNode.removeChild(sl); }, 700);
					} catch (e) { }
				},

				// 12. 烬·曹植 【醉墨·墨护】素雪墨屏 & 【寻笺】飞笺聚散
				czShield: function (player) {
					try {
						if (!ensureStyle() || !player) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(player);
						spawnRing(pos.x, pos.y, Math.max(pos.w * 1.15, 126), '2.5px solid rgba(186,230,253,.95)', '0 0 24px rgba(56,189,248,.85),inset 0 0 16px rgba(224,242,254,.55)');
						spawnCzParticles(layer, pos.x, pos.y, pos.w * 0.9, pos.h * 0.7, 5, 'mix');
					} catch (e) { }
				},
				czPaperBurst: function (player, count) {
					try {
						if (!ensureStyle() || !player) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(player);
						spawnRing(pos.x, pos.y, Math.max(pos.w, 110), '2px solid rgba(246,214,142,.92)', '0 0 20px rgba(125,211,252,.85)');
						spawnCzParticles(layer, pos.x, pos.y, pos.w * 0.9, pos.h * 0.7, count || 6, 'paper');
					} catch (e) { }
				},

				// 13. 烬·曹植 【笺·赋诗】素笺温润回血摸牌特效
				czFushi: function (target) {
					try {
						if (!ensureStyle() || !target) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var pos = getRelRect(target);
						spawnRing(pos.x, pos.y, Math.max(pos.w, 116), '2px solid rgba(145,225,255,.95)', '0 0 22px rgba(250,214,132,.8)');
						var cardEl = document.createElement('img');
						cardEl.className = 'xlcj-cz-fushi-card';
						cardEl.src = czImg('xlcj_cz_paper.png');
						cardEl.style.left = pos.x.toFixed(0) + 'px';
						cardEl.style.top = pos.y.toFixed(0) + 'px';
						layer.appendChild(cardEl);
						setTimeout(function () { if (cardEl.parentNode) cardEl.parentNode.removeChild(cardEl); }, 1100);
						spawnCzParticles(layer, pos.x, pos.y, pos.w * 0.85, pos.h * 0.65, 6, 'mix');
					} catch (e) { }
				},

				// 14. 烬·曹植 【笺·讨逆】靛青朱砂双色诗火爆裂
				czTaoni: function (source, target, dmg) {
					try {
						if (!ensureStyle() || !target) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var tp = getRelRect(target);
						var fire = document.createElement('img');
						fire.className = 'xlcj-cz-fire-el';
						fire.src = czImg('xlcj_cz_fire.png');
						var fsz = Math.max(tp.w * 1.95, 220) + Math.min(80, ((dmg || 1) - 1) * 28);
						fire.style.width = fsz.toFixed(0) + 'px';
						fire.style.height = fsz.toFixed(0) + 'px';
						fire.style.left = tp.x.toFixed(0) + 'px';
						fire.style.top = tp.y.toFixed(0) + 'px';
						fire.style.setProperty('--fdur', '960ms');
						layer.appendChild(fire);
						setTimeout(function () { if (fire.parentNode) fire.parentNode.removeChild(fire); }, 1020);
						spawnRing(tp.x, tp.y, Math.max(tp.w, 126), '3px solid rgba(226,76,62,.95)', '0 0 28px rgba(56,189,248,.9)');
						spawnCzParticles(layer, tp.x, tp.y, tp.w * 0.9, tp.h * 0.7, 7, 'mix');
						var arena = (typeof ui != 'undefined' && ui && ui.arena) ? ui.arena : document.querySelector('#arena');
						if (arena && !arena.classList.contains('xlcj-shaking')) {
							arena.classList.add('xlcj-shaking');
							setTimeout(function () { arena.classList.remove('xlcj-shaking'); }, 240);
						}
					} catch (e) { }
				},

				// 15. 烬·曹植 【作笺·挥毫落纸】宣纸墨条 + 朱砂方印（封手 / 缄口）
				czSeal: function (target, stampText) {
					try {
						if (!ensureStyle() || !target) return;
						preloadCzAssets();
						var layer = getLayer('xlcj-vfx-root');
						if (!layer) return;
						var tp = getRelRect(target);
						var wrap = document.createElement('div');
						wrap.className = 'xlcj-cz-seal-wrap';
						wrap.style.left = tp.x.toFixed(0) + 'px';
						wrap.style.top = tp.y.toFixed(0) + 'px';
						wrap.innerHTML = '<div class="xlcj-cz-seal-stamp">' + (stampText || '封手') + '</div>';
						layer.appendChild(wrap);
						setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 1240);
						spawnCzParticles(layer, tp.x, tp.y, tp.w * 0.8, tp.h * 0.6, 5, 'petal');
					} catch (e) { }
				},
			};
		})();

		// =================================================================
		// 仿曹髦专属竖向「烬火轨 + 里程碑/形态牌匾」UI 管理器
		// =================================================================
		game.xlcjUi = (function () {
			function getXlcjKind(player) {
				if (!player) return null;
				var n1 = player.name || player.name1 || '';
				var n2 = player.name2 || '';
				if (n1 == 'xlcj_zhugeliang' || n2 == 'xlcj_zhugeliang') return 'zgl';
				if (n1 == 'xlcj_liubei' || n2 == 'xlcj_liubei') return 'lb';
				if (n1 == 'xlcj_caomao' || n2 == 'xlcj_caomao') return 'cm';
				if (n1 == 'xlcj_caozhi' || n2 == 'xlcj_caozhi') return 'cz';
				if (n1 == 'xlcj_weiyan' || n2 == 'xlcj_weiyan') return 'wy';
				if (n1 == 'xlcj_jiangwei' || n2 == 'xlcj_jiangwei') return 'jw';
				return null;
			}

			function getPlaqueDefs(kind, player) {
				var m = (player && player.storage && player.storage.xlcj_jin_milestones) ? player.storage.xlcj_jin_milestones : {};
				if (kind == 'cz') {
					return [
						{ text: '二烬 得基', lit: !!m[2], title: '2 烬：摸三张牌，回合开始随机获得一张基本牌' },
						{ text: '四烬 畅饮', lit: !!m[4], title: '4 烬：用基本牌摸1牌，用【酒】后下张非酒牌无距无次' },
						{ text: '七烬 续命', lit: !!m[7], title: '7 烬：当前回合结束后立即执行额外回合' },
						{ text: '九烬 作笺', lit: !!m[9], title: '9 烬：获得【作笺】，回复1点体力并摸两张牌' },
					];
				}
				if (kind == 'cm') {
					return [
						{ text: '二烬 破距', lit: !!m[2], title: '2 烬：摸三张牌，对「裂」目标使用牌无距离限制' },
						{ text: '四烬 强中', lit: !!m[4], title: '4 烬：杀上限+1，对「裂」目标杀与决斗不可响应' },
						{ text: '七烬 续命', lit: !!m[7], title: '7 烬：当前回合结束后立即执行额外回合' },
						{ text: '九烬 血辇', lit: !!m[9], title: '9 烬：获得【血辇】，回复1点体力并摸两张牌' },
					];
				}
				if (kind == 'zgl') {
					var st = (player && player.storage) ? player.storage.xlcj_zgl_stance : null;
					var stLabel = st == 'both' ? '星落双开' : (st == 'def' ? '八阵 · 守' : (st == 'atk' ? '北伐 · 攻' : '经天待选'));
					var stCls = st == 'both' ? 'stance-both' : (st == 'def' ? 'stance-def' : (st == 'atk' ? 'stance-atk' : ''));
					return [
						{ text: stLabel, cls: stCls, title: '当前经天形态：' + stLabel },
						{ text: '二烬 检囊', lit: !!m[2], title: '2 烬：摸两张牌并检索一张锦囊牌' },
						{ text: '四烬 隆中', lit: !!m[4], title: '4 烬：手牌上限+2、锦囊无距、用锦囊摸牌(限2次)' },
						{ text: '六烬 六出', lit: !!m[6], title: '6 烬：杀与普通伤害锦囊强中、首伤令他人横置或弃1牌' },
						{ text: '七烬 续命', lit: !!m[7], title: '7 烬：额外回合且回合开始回1血摸1牌（9烬双开且每轮回1血）' },
					];
				}
				if (kind == 'lb') {
					return [
						{ text: '二烬 摸三', lit: !!m[2], title: '2 烬：摸三张牌' },
						{ text: '四烬 双决', lit: !!m[4], title: '4 烬：杀上限+1、前X张基本/普通锦囊双结算' },
						{ text: '七烬 续命', lit: !!m[7], title: '7 烬：当前回合结束后立即执行额外回合' },
						{ text: '九烬 龙怒', lit: !!m[9], title: '9 烬：获得【龙怒】并立即插入额外回合' },
					];
				}
				if (kind == 'wy') {
					return [
						{ text: '二烬 摸三', lit: !!m[2], title: '2 烬：摸三张牌' },
						{ text: '四烬 嗜血', lit: !!m[4], title: '4 烬：杀上限+1无距、前X张造伤杀回血' },
						{ text: '七烬 续命', lit: !!m[7], title: '7 烬：当前回合结束后立即执行额外回合' },
						{ text: '九烬 焚栈', lit: !!m[9], title: '9 烬：上限+1回1血并重置【焚栈】' },
					];
				}
				return [
					{ text: '二烬 摸三', lit: !!m[2], title: '2 烬：摸三张牌' },
					{ text: '四烬 破阵', lit: !!m[4], title: '4 烬：杀上限+1、每回合首杀无距' },
					{ text: '七烬 续命', lit: !!m[7], title: '7 烬：当前回合结束后立即执行额外回合' },
					{ text: '九烬 九伐', lit: !!m[9], title: '9 烬：获得限定技【九伐】' },
				];
			}

			function removePlayerNodes(pid) {
				var h = document.getElementById('xlcj-hud-' + pid);
				if (h && h.parentNode) h.parentNode.removeChild(h);
				var p = document.getElementById('xlcj-plaques-' + pid);
				if (p && p.parentNode) p.parentNode.removeChild(p);
				var a = document.getElementById('xlcj-aura-' + pid);
				if (a && a.parentNode) a.parentNode.removeChild(a);
			}

			function getSkillAvoidTop(host, boxLeft, boxRight, curTop, curBottom) {
				try {
					if (!host || !host.getBoundingClientRect) return curTop;
					var hr = host.getBoundingClientRect();
					var nodes = [];
					if (typeof ui != 'undefined' && ui && ui.skillControl) nodes.push(ui.skillControl);
					var q = document.querySelectorAll('.skill-control, #skill, .skill-controls');
					for (var i = 0; i < q.length; i++) nodes.push(q[i]);
					var bestTop = curTop;
					for (var j = 0; j < nodes.length; j++) {
						var el = nodes[j];
						if (!el || !el.getBoundingClientRect) continue;
						var r = el.getBoundingClientRect();
						if (!r || r.width < 10 || r.height < 10) continue;
						var rl = r.left - hr.left;
						var rr = r.right - hr.left;
						var rt = r.top - hr.top;
						var rb = r.bottom - hr.top;
						if (rr > boxLeft && rl < boxRight && rb > bestTop && rt < curBottom) {
							bestTop = Math.min(bestTop, rt - (curBottom - curTop) - 6);
						}
					}
					return Math.max(6, bestTop);
				} catch (e) {
					return curTop;
				}
			}

			function syncPlayer(player) {
				try {
					if (!XLCJ_VFX || !player || !game.xlcjVfx) return;
					if (!game.xlcjVfx.ensureStyle()) return;
					var uiLayer = game.xlcjVfx.getLayer('xlcj-ui-root');
					if (!uiLayer) return;
					var pid = player.playerid || ('p_' + (player.dataset ? player.dataset.position : '0'));
					var kind = getXlcjKind(player);
					if (!kind || !player.isIn() || player.isDead() || (_status && _status.over)) {
						removePlayerNodes(pid);
						return;
					}
					var rect = game.xlcjVfx.getRelRect(player);
					if (rect.w < 20 || rect.h < 20) return;

					// 1) 外框常驻光环（解决 createHighLight z-index:-5 被皮肤遮挡）
					var auraId = 'xlcj-aura-' + pid;
					var aura = document.getElementById(auraId);
					var amode = player._xlcjAuraMode || null;
					if (amode) {
						if (!aura) {
							aura = document.createElement('div');
							aura.id = auraId;
							uiLayer.appendChild(aura);
						}
						aura.className = 'xlcj-aura-box mode-' + amode;
						aura.style.left = (rect.left - 3) + 'px';
						aura.style.top = (rect.top - 3) + 'px';
						aura.style.width = (rect.w + 6) + 'px';
						aura.style.height = (rect.h + 6) + 'px';
					} else if (aura && aura.parentNode) {
						aura.parentNode.removeChild(aura);
					}

					// 2) 仿曹髦竖向「烬火柱」+ 顶置紧凑「里程碑牌匾」（绝不遮挡侧边技能框）
					var isMe = (typeof game != 'undefined' && player === game.me);
					var hudId = 'xlcj-hud-' + pid;
					var hud = document.getElementById(hudId);
					if (!hud) {
						hud = document.createElement('div');
						hud.id = hudId;
						hud.className = 'xlcj-hud';
						hud._kind = kind;
						hud._isMe = isMe;

						var pillar = document.createElement('div');
						pillar.className = 'xlcj-pillar';
						var badge = document.createElement('div');
						badge.className = 'xlcj-pillar-badge';
						var track = document.createElement('div');
						track.className = 'xlcj-pillar-track';
						var fill = document.createElement('div');
						fill.className = 'xlcj-pillar-fill';
						var tip = document.createElement('div');
						tip.className = 'xlcj-pillar-tip';
						track.appendChild(fill);
						pillar.appendChild(badge);
						pillar.appendChild(track);
						pillar.appendChild(tip);

						pillar.onclick = function (ev) {
							if (ev && ev.stopPropagation) ev.stopPropagation();
							if (typeof game != 'undefined' && player === game.me) {
								window.__xlcjPlaquesHidden = !window.__xlcjPlaquesHidden;
								syncPlayer(player);
							}
							var curN = player.countMark('xlcj_jin');
							var totN = (player.storage && player.storage.xlcj_jin_total) || 0;
							var tipStr = (typeof game != 'undefined' && player === game.me)
								? (' ｜ 再次点击火柱可' + (window.__xlcjPlaquesHidden ? '展开' : '收起') + '进度牌匾')
								: '';
							game.xlcjVfx.milestone(player, '星落成烬 · 烬火轨', '当前持有「烬」：' + curN + ' ｜ 本局累计：' + totN + ' / 9' + tipStr);
						};

						hud._badge = badge;
						hud._fill = fill;
						hud._pillar = pillar;
						hud.appendChild(pillar);
						uiLayer.appendChild(hud);
					}

					// 仅 20px 宽的竖向烬火柱紧贴武将框外沿，不侵入技能按钮区
					var pillarW = 20;
					var hudH = Math.max(136, Math.min(182, Math.round(rect.h)));
					hud._pillar.style.height = hudH + 'px';
					var putLeft = rect.left >= (pillarW + 8);
					if (putLeft) {
						hud.style.left = Math.round(rect.left - pillarW - 4) + 'px';
					} else {
						hud.style.left = Math.round(rect.right + 4) + 'px';
					}
					hud.style.top = Math.round(rect.top + (rect.h - hudH) / 2) + 'px';

					var cur = player.countMark('xlcj_jin');
					var total = (player.storage && player.storage.xlcj_jin_total) || 0;
					var pct = Math.min(100, Math.round((total / 9) * 100));
					hud._badge.textContent = String(cur);
					hud._pillar.title = '当前「烬」：' + cur + ' | 累计获得：' + total + '/9（点击收起/展开牌匾）';
					hud._fill.style.height = pct + '%';

					// 主控玩家在武将框正上方渲染 2 列紧凑牌匾（pointer-events:none 完全鼠标穿透）
					var pqId = 'xlcj-plaques-' + pid;
					var plaquesBox = document.getElementById(pqId);
					if (isMe && !window.__xlcjPlaquesHidden) {
						if (!plaquesBox) {
							plaquesBox = document.createElement('div');
							plaquesBox.id = pqId;
							plaquesBox.className = 'xlcj-hud-plaques';
							uiLayer.appendChild(plaquesBox);
						}
						var defs = getPlaqueDefs(kind, player);
						if (plaquesBox.children.length !== defs.length) {
							plaquesBox.innerHTML = '';
							for (var i = 0; i < defs.length; i++) {
								var pq = document.createElement('div');
								pq.className = 'xlcj-plaque';
								plaquesBox.appendChild(pq);
							}
						}
						for (var j = 0; j < defs.length; j++) {
							var node = plaquesBox.children[j];
							var d = defs[j];
							var isFull = (defs.length % 2 === 1 && j === 0);
							node.textContent = d.text;
							node.className = 'xlcj-plaque' + (isFull ? ' full-row' : '') + (d.lit ? ' lit' : '') + (d.cls ? (' ' + d.cls) : '');
						}
						var pqW = Math.max(142, Math.min(168, Math.round(rect.w)));
						var rows = Math.ceil(defs.length / 2);
						var pqH = rows * 21 + Math.max(0, rows - 1) * 3;
						plaquesBox.style.width = pqW + 'px';
						var pqLeft = Math.max(4, Math.min(rect.hostW - pqW - 4, Math.round(rect.right - pqW)));
						var pqTop = Math.max(6, Math.round(rect.top - pqH - 6));
						var hostEl = (typeof ui != 'undefined' && ui && ui.window) ? ui.window : document.body;
						pqTop = Math.round(getSkillAvoidTop(hostEl, pqLeft, pqLeft + pqW, pqTop, pqTop + pqH));
						plaquesBox.style.left = pqLeft + 'px';
						plaquesBox.style.top = pqTop + 'px';
					} else if (plaquesBox && plaquesBox.parentNode) {
						plaquesBox.parentNode.removeChild(plaquesBox);
					}
				} catch (e) { }
			}

			function syncAll() {
				try {
					if (!XLCJ_VFX) return;
					var uiLayer = document.getElementById('xlcj-ui-root');
					if (!game || !game.players || !game.players.length || (_status && _status.over)) {
						if (uiLayer) uiLayer.innerHTML = '';
						return;
					}
					var aliveIds = {};
					for (var i = 0; i < game.players.length; i++) {
						var p = game.players[i];
						if (getXlcjKind(p)) {
							var pid = p.playerid || ('p_' + (p.dataset ? p.dataset.position : i));
							aliveIds['xlcj-hud-' + pid] = true;
							aliveIds['xlcj-plaques-' + pid] = true;
							aliveIds['xlcj-aura-' + pid] = true;
							syncPlayer(p);
						}
					}
					if (uiLayer) {
						var kids = Array.prototype.slice.call(uiLayer.children);
						for (var k = 0; k < kids.length; k++) {
							if (!aliveIds[kids[k].id] && kids[k].parentNode) {
								kids[k].parentNode.removeChild(kids[k]);
							}
						}
					}
				} catch (e) { }
			}

			function startWatcher() {
				if (typeof window == 'undefined' || window.__xlcjUiTimer) return;
				if (game.xlcjVfx) game.xlcjVfx.ensureStyle();
				window.__xlcjUiTimer = setInterval(syncAll, 360);
			}

			return {
				syncPlayer: syncPlayer,
				syncAll: syncAll,
				startWatcher: startWatcher,
			};
		})();

		// 供 content（new Function 沙箱）统一结算「烬」获取与里程碑解锁，避免重复逻辑
		game.xlcjApplyJin = function (player, num, mode) {
			if (!player || !player.isIn() || !num || num <= 0) return;
			var who = mode || 'jw';
			if (!player.hasSkill('xlcj_jin')) player.addSkill('xlcj_jin');
			player.addMark('xlcj_jin', num, false);
			player.storage.xlcj_jin_total = (player.storage.xlcj_jin_total || 0) + num;
			if (!player.storage.xlcj_jin_milestones) player.storage.xlcj_jin_milestones = {};
			var m = player.storage.xlcj_jin_milestones;
			var total = player.storage.xlcj_jin_total;
			game.log(player, '获得了', get.cnNumber(num), '个', '#g【烬】', '（当前', player.countMark('xlcj_jin'), '个，本局累计', total, '个）');
			if (game.xlcjVfx) game.xlcjVfx.emberBurst(player, num);
			if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
			if (total >= 2 && !m[2]) {
				m[2] = true;
				if (who == 'zgl') {
					game.log(player, '触发【烬攫】（累计 2 个「烬」）：摸两张牌并检索一张锦囊牌');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 二烬初燃', '摸两张牌并检索一张锦囊牌');
					player.draw(2);
					var trickCard = get.cardPile2(function (c) {
						var tp = get.type(c);
						return tp == 'trick' || tp == 'delay';
					});
					if (!trickCard) {
						trickCard = get.discardPile(function (c) {
							var tp = get.type(c);
							return tp == 'trick' || tp == 'delay';
						});
					}
					if (trickCard) player.gain(trickCard, 'gain2');
				} else if (who == 'cm') {
					player.addSkill('xlcj_cm_mile2_mod');
					game.log(player, '触发【烬攫】（累计 2 个「烬」）：摸三张牌，对有「裂」标记的角色使用牌无距离限制');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 二烬淬锋', '摸三张牌 · 对「裂」无距离限制');
					player.draw(3);
				} else if (who == 'cz') {
					player.addSkill('xlcj_cz_mile2_draw');
					game.log(player, '触发【烬攫】（累计 2 个「烬」）：摸三张牌，此后回合开始时随机获得一张基本牌');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 二烬得基', '摸三张牌 · 回合开始获随机基本牌', 'ice');
					player.draw(3);
				} else {
					game.log(player, '触发【烬攫】（累计 2 个「烬」）：摸三张牌');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 二烬初燃', '摸三张牌');
					player.draw(3);
				}
			}
			if (total >= 4 && !m[4]) {
				m[4] = true;
				if (who == 'wy') {
					player.addSkill('xlcj_wy_mile4_mod');
					player.addSkill('xlcj_wy_mile4_heal');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：出牌阶段使用【杀】次数上限 +1 且无距离限制，前 X 张造伤【杀】吸血');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬破阵', '出杀上限+1且无距 · 残血吸血');
				} else if (who == 'zgl') {
					player.addSkill('xlcj_zgl_mile4_mod');
					player.addSkill('xlcj_zgl_mile4_draw');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：手牌上限 +2、锦囊牌无距离限制、使用锦囊后摸牌（每回合限两次）');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬隆中', '手牌上限+2 · 锦囊无距 · 用锦囊摸牌(限2次)');
				} else if (who == 'lb') {
					player.addSkill('xlcj_lb_mile4_mod');
					player.addSkill('xlcj_lb_mile4_double');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：出牌阶段使用【杀】次数上限 +1，每回合前 X 张基本牌或普通锦囊牌结算两次（X 为已损体力，至少 1 且至多 2）');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬昭烈', '出杀上限+1 · 前X张牌双重结算');
				} else if (who == 'cm') {
					player.addSkill('xlcj_cm_mile4_mod');
					player.addSkill('xlcj_cm_mile4_hit');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：出牌阶段使用【杀】次数上限 +1，且对有「裂」标记的角色使用的【杀】和【决斗】不可被响应');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬裂甲', '出杀上限+1 · 对「裂」杀与决斗不可响应');
				} else if (who == 'cz') {
					player.addSkill('xlcj_cz_mile4_buff');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：使用基本牌后摸一张牌，使用【酒】后本回合下一张非【酒】牌无距离和次数限制');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬畅饮', '用基本牌摸1 · 用酒后下张牌无距无次', 'ice');
				} else {
					player.addSkill('xlcj_jw_mile4_mod');
					game.log(player, '触发【烬攫】（累计 4 个「烬」）：出牌阶段使用【杀】的次数上限 +1，且每回合首次使用【杀】无距离限制');
					if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 四烬破阵', '出杀上限+1 · 每回合首杀无距');
				}
			}
			if (who == 'zgl' && total >= 6 && !m[6]) {
				m[6] = true;
				player.addSkill('xlcj_zgl_mile6_buff');
				game.log(player, '触发【烬攫】（累计 6 个「烬」）：【杀】和普通伤害锦囊不可被响应，每回合首次造成伤害后可令一名其他角色横置或弃置一张牌');
				if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 六出祁山', '杀与伤害锦囊强中 · 首伤横置或弃牌', 'purple');
			}
			if (total >= 7 && !m[7]) {
				m[7] = true;
				if (who == 'zgl') {
					player.storage.xlcj_zgl_extra_bonus = true;
					player.addSkill('xlcj_zgl_mile7_bonus');
				}
				player.insertPhase(null, true);
				game.log(player, '触发【烬攫】（累计 7 个「烬」）：当前回合结束后立即执行一个额外回合');
				if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 七星续命', '当前回合结束后立即执行额外回合');
			}
			if (total >= 9 && !m[9]) {
				m[9] = true;
				if (who == 'wy') {
					game.log(player, '触发【烬攫】（累计 9 个「烬」）：增加 1 点体力上限并回复 1 点体力，且重置【焚栈】');
					player.gainMaxHp(1);
					player.recover(1);
					if ((player.awakenedSkills && player.awakenedSkills.contains('xlcj_wy_fenzhan')) || player.storage.xlcj_wy_fenzhan) {
						delete player.storage.xlcj_wy_fenzhan;
						player.restoreSkill('xlcj_wy_fenzhan');
						game.log(player, '重置了限定技', '#g【焚栈】');
					}
					if (game.xlcjVfx) game.xlcjVfx.starfall(player, '星落成烬', '九烬圆满 · 上限+1 回1血 · 焚栈重置');
				} else if (who == 'zgl') {
					game.log(player, '触发【烬攫】（累计 9 个「烬」）：永久同时开启【北伐】与【八阵】双形态，此后每轮开始回复 1 点体力');
					game.xlcjSwitchZglStance(player, 'both');
					player.addSkill('xlcj_zgl_mile9_round');
					if (game.xlcjVfx) game.xlcjVfx.starfall(player, '星落成烬', '北伐 × 八阵 双形态永久同开', 'both');
				} else if (who == 'lb') {
					if (!player.hasSkill('xlcj_lb_longnu')) {
						player.addSkillLog('xlcj_lb_longnu');
					}
					player.insertPhase(null, true);
					game.log(player, '触发【烬攫】（累计 9 个「烬」）：获得技能【龙怒】并立即插入一个额外回合');
					if (game.xlcjVfx) {
						game.xlcjVfx.starfall(player, '星落成烬', '九烬圆满 · 【龙怒】觉醒 · 额外回合');
						game.xlcjVfx.setAura(player, 'rage');
					}
				} else if (who == 'cm') {
					if (!player.hasSkill('xlcj_cm_xuenian')) {
						player.addSkillLog('xlcj_cm_xuenian');
					}
					if (player.hp < player.maxHp) player.recover(1);
					player.draw(2);
					game.log(player, '触发【烬攫】（累计 9 个「烬」）：获得技能【血辇】，回复 1 点体力并摸两张牌');
					if (game.xlcjVfx) {
						game.xlcjVfx.starfall(player, '星落成烬', '九烬圆满 · 【血辇】觉醒 · 回1血摸2牌');
						game.xlcjVfx.setAura(player, 'rage');
					}
				} else if (who == 'cz') {
					if (!player.hasSkill('xlcj_cz_zuojian')) {
						player.addSkillLog('xlcj_cz_zuojian');
					}
					if (player.hp < player.maxHp) player.recover(1);
					player.draw(2);
					game.log(player, '触发【烬攫】（累计 9 个「烬」）：获得技能【作笺】，回复 1 点体力并摸两张牌');
					if (game.xlcjVfx) {
						game.xlcjVfx.czAwaken(player);
						game.xlcjVfx.setAura(player, 'cz-awake');
					}
				} else {
					if (!player.hasSkill('xlcj_jw_jiufa')) {
						player.addSkillLog('xlcj_jw_jiufa');
					}
					if (game.xlcjVfx) game.xlcjVfx.starfall(player, '星落成烬', '九烬圆满 · 限定技【九伐】解锁');
				}
			}
		};

		// 动态拼接【烬攫】里程碑进度文案
		game.xlcjFormatJinjueDesc = function (base, player, items) {
			if (!player) {
				var plain = [];
				for (var i = 0; i < items.length; i++) {
					plain.push(items[i][0] + ' 个：' + items[i][1]);
				}
				return base + plain.join('；') + '。';
			}
			var cur = player.countMark('xlcj_jin');
			var total = player.storage.xlcj_jin_total || 0;
			var m = player.storage.xlcj_jin_milestones || {};
			var tags = [];
			for (var j = 0; j < items.length; j++) {
				var k = items[j][0];
				var desc = items[j][2] || items[j][1];
				tags.push(m[k] ? '<span style="color:#ffd27d">[' + k + '烬✓ ' + desc + ']</span>' : '[' + k + '烬 ' + desc + ']');
			}
			return base + '<br>' + tags.join(' ') + '<br><span style="color:#ff9966">当前持有「烬」：' + cur + '｜本局累计获得：' + total + '</span>';
		};

		// 枚举当前可合法使用的基本牌 / 普通锦囊牌（遵循距离与次数限制）
		game.xlcjGetUsableCards = function (player, type) {
			var list = [];
			for (var i = 0; i < lib.inpile.length; i++) {
				var name = lib.inpile[i];
				if (get.type(name) != type) continue;
				if (player.hasUseTarget({ name: name, isCard: true }, true, true)) {
					list.push([type == 'basic' ? '基本' : '锦囊', '', name]);
				}
				if (type == 'basic' && name == 'sha' && lib.inpile_nature) {
					for (var j = 0; j < lib.inpile_nature.length; j++) {
						var nat = lib.inpile_nature[j];
						if (player.hasUseTarget({ name: 'sha', nature: nat, isCard: true }, true, true)) {
							list.push(['基本', '', 'sha', nat]);
						}
					}
				}
			}
			return list;
		};

		// 记录本出牌阶段【燃灰】已用次数
		game.xlcjConsumeRanhuiUse = function (player, phaseUse) {
			if (!player.storage.xlcj_jw_ranhui_stat || player.storage.xlcj_jw_ranhui_stat.phase !== phaseUse) {
				player.storage.xlcj_jw_ranhui_stat = { phase: phaseUse, count: 0 };
			}
			player.storage.xlcj_jw_ranhui_stat.count += 1;
		};

		// 判断【烈斩】指定属性【杀】在当前使用/打出事件中是否合法
		game.xlcjCanUseLiezhanSha = function (player, evt, nature) {
			if (!player || !evt || !evt.filterCard) return false;
			var cardObj = { name: 'sha', isCard: true, storage: { xlcj_wy_liezhan: true } };
			if (nature) cardObj.nature = nature;
			if (!evt.filterCard(cardObj, player, evt)) return false;
			if (evt.name == 'chooseToUse') {
				var tf = evt.filterTarget || lib.filter.filterTarget;
				return game.hasPlayer(function (current) {
					return tf(cardObj, player, current);
				});
			}
			return true;
		};

		// 枚举【烈斩】当前可合法使用或打出的各属性【杀】列表
		game.xlcjGetLiezhanCards = function (player, evt) {
			var list = [];
			var seen = { '': true };
			var candidates = [''];
			if (lib.inpile_nature && lib.inpile_nature.length) {
				for (var i = 0; i < lib.inpile_nature.length; i++) {
					var nat = lib.inpile_nature[i];
					if (nat && !seen[nat]) {
						seen[nat] = true;
						candidates.push(nat);
					}
				}
			}
			for (var j = 0; j < candidates.length; j++) {
				var nature = candidates[j];
				if (game.xlcjCanUseLiezhanSha(player, evt, nature)) {
					list.push(nature ? ['基本', '', 'sha', nature] : ['基本', '', 'sha']);
				}
			}
			return list;
		};

		// 切换烬·诸葛亮形态（'atk' 北伐 / 'def' 八阵 / 'both' 双开），自动维护子技能与立绘
		game.xlcjSwitchZglStance = function (player, mode) {
			if (!player || !player.isIn()) return;
			var atkSkills = ['xlcj_zgl_beifa_mod', 'xlcj_zgl_beifa_buff', 'xlcj_zgl_tianlei'];
			var defSkills = ['xlcj_zgl_bazhen_equip', 'xlcj_zgl_kongcheng', 'xlcj_zgl_qimen'];
			player.storage.xlcj_zgl_stance = mode;
			if (mode == 'atk') {
				for (var i = 0; i < defSkills.length; i++) player.removeSkill(defSkills[i]);
				for (var j = 0; j < atkSkills.length; j++) player.addSkill(atkSkills[j]);
			} else if (mode == 'def') {
				for (var k = 0; k < atkSkills.length; k++) player.removeSkill(atkSkills[k]);
				for (var l = 0; l < defSkills.length; l++) player.addSkill(defSkills[l]);
			} else {
				for (var a = 0; a < atkSkills.length; a++) player.addSkill(atkSkills[a]);
				for (var d = 0; d < defSkills.length; d++) player.addSkill(defSkills[d]);
			}
			player.markSkill('xlcj_zgl_jingtian');
			if (game.xlcjVfx) {
				game.xlcjVfx.setAura(player, mode);
				if (mode == 'atk') game.xlcjVfx.milestone(player, '经天 · 北伐形态', '出杀+1 · 首杀/锦囊多指与增伤 · 解锁【天雷】');
				else if (mode == 'def') game.xlcjVfx.milestone(player, '经天 · 八阵形态', '八卦改判 · 空城回血 · 解锁【奇门】', 'ice');
			}
			if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
		};

		// 判断目标是否受烬·诸葛亮【星律】压制（本轮未受伤、未失体力且体力上限未变化）
		game.xlcjIsXinglvTarget = function (player, target) {
			if (!player || !target || target == player || !target.isIn()) return false;
			return target.storage.xlcj_zgl_round_changed !== game.roundNumber;
		};

		// 枚举【天雷】第 2 项可转化的普通锦囊牌与属性【杀】（无次数限制）
		game.xlcjGetZglTianleiCards = function (player) {
			var list = [];
			if (lib.inpile_nature && lib.inpile_nature.length) {
				for (var i = 0; i < lib.inpile_nature.length; i++) {
					var nat = lib.inpile_nature[i];
					if (nat && player.hasUseTarget({ name: 'sha', nature: nat, isCard: true, storage: { xlcj_zgl_tianlei_free: true } }, true, false)) {
						list.push(['基本', '', 'sha', nat]);
					}
				}
			}
			for (var j = 0; j < lib.inpile.length; j++) {
				var name = lib.inpile[j];
				if (get.type(name) != 'trick') continue;
				if (player.hasUseTarget({ name: name, isCard: true, storage: { xlcj_zgl_tianlei_free: true } }, true, false)) {
					list.push(['锦囊', '', name]);
				}
			}
			return list;
		};

		// 判断是否为烬·刘备【昭烈】无距强中适用的牌（【杀】或普通伤害类锦囊牌）
		game.xlcjIsZhaolieCard = function (card) {
			if (!card) return false;
			var cn = card.viewAs || card.name;
			if (cn == 'sha') return true;
			return get.type(card) == 'trick' && Boolean(get.tag(card, 'damage'));
		};

		// 枚举烬·刘备【薪德】当前可合法视为使用的基本牌（无距离限制、每种牌名每回合限一次）
		game.xlcjGetXindeBasicCards = function (player, phase) {
			var list = [];
			var st = player.storage.xlcj_lb_xd_used;
			var usedNames = (st && st.phase === phase) ? st.names : [];
			for (var i = 0; i < lib.inpile.length; i++) {
				var name = lib.inpile[i];
				if (get.type(name) != 'basic') continue;
				if (usedNames.contains(name)) continue;
				if (player.hasUseTarget({ name: name, isCard: true }, false, true)) {
					list.push(['基本', '', name]);
				}
				if (name == 'sha' && lib.inpile_nature) {
					for (var j = 0; j < lib.inpile_nature.length; j++) {
						var nat = lib.inpile_nature[j];
						if (nat && player.hasUseTarget({ name: 'sha', nature: nat, isCard: true }, false, true)) {
							list.push(['基本', '', 'sha', nat]);
						}
					}
				}
			}
			return list;
		};

		// 烬·曹髦 Helper：获取/初始化本出牌阶段【孤锋】状态（淬锋与拔剑已用次数）
		game.xlcjEnsureCmGfStat = function (player, phaseUse) {
			if (!player.storage.xlcj_cm_gf_stat || player.storage.xlcj_cm_gf_stat.phase !== phaseUse) {
				player.storage.xlcj_cm_gf_stat = { phase: phaseUse, cuifengUsed: 0, bajianUsed: 0 };
			}
			return player.storage.xlcj_cm_gf_stat;
		};

		// 烬·曹髦 Helper：获取/初始化本回合【斩阙/血刃】状态（逐锋重置次数、破裂总数与血刃失血次数）
		game.xlcjEnsureCmZqStat = function (player, phase) {
			if (!player.storage.xlcj_cm_zq_stat || player.storage.xlcj_cm_zq_stat.phase !== phase) {
				player.storage.xlcj_cm_zq_stat = { phase: phase, zhufengCount: 0, lieRemoved: 0, bloodBajianCount: 0 };
			}
			return player.storage.xlcj_cm_zq_stat;
		};

		// 烬·曹髦 Helper：枚举【孤锋·拔剑】按花色或血辇超频可合法使用的虚拟牌列表（无距离和次数限制）
		game.xlcjGetCmBajianCards = function (player, mode) {
			var list = [];
			if (!player || !player.isIn()) return list;
			var candidates = [];
			if (mode == 'red' || mode == 'all') {
				candidates.push(['基本', '', 'sha', 'fire']);
				candidates.push(['锦囊', '', 'juedou']);
			}
			if (mode == 'black' || mode == 'all') {
				candidates.push(['基本', '', 'sha', 'thunder']);
				candidates.push(['锦囊', '', 'tiesuo']);
			}
			for (var i = 0; i < candidates.length; i++) {
				var item = candidates[i];
				var vcard = { name: item[2], isCard: true, storage: { xlcj_cm_bajian_free: true } };
				if (item[3]) vcard.nature = item[3];
				if (player.hasUseTarget(vcard, false, false)) {
					list.push(item);
				}
			}
			return list;
		};

		// 烬·曹髦 Helper：判断当前是否满足发动【孤锋·拔剑】的条件（支持耗 1 烬或血刃失 1 血，每回合失血限 2 次）
		game.xlcjCanCmBajian = function (player, phase) {
			if (!player || !player.isIn()) return false;
			var zq = player.storage.xlcj_cm_zq_stat;
			var bloodUsed = (zq && phase && zq.phase === phase) ? (zq.bloodBajianCount || 0) : 0;
			var canJin = player.countMark('xlcj_jin') >= 1;
			var canHp = player.hp > 0 && bloodUsed < 2;
			if (!canJin && !canHp) return false;
			if (phase && player.storage.xlcj_cm_xn_phase === phase) {
				return game.xlcjGetCmBajianCards(player, 'all').length > 0;
			}
			var hs = player.getCards('h');
			if (!hs || !hs.length) return false;
			var hasRed = false;
			var hasBlack = false;
			for (var i = 0; i < hs.length; i++) {
				var col = get.color(hs[i], player);
				if (col == 'red') hasRed = true;
				else if (col == 'black') hasBlack = true;
			}
			if (hasRed && game.xlcjGetCmBajianCards(player, 'red').length > 0) return true;
			if (hasBlack && game.xlcjGetCmBajianCards(player, 'black').length > 0) return true;
			return false;
		};

		// 烬·曹髦 Helper：在【孤锋·拔剑】确认出牌瞬间（oncard）结算扣烬/血刃失血与计次，防止被【斩阙】重置覆盖
		game.xlcjPayCmBajian = function (player, card) {
			if (card) {
				if (!card.storage) card.storage = {};
				card.storage.xlcj_cm_bajian_free = true;
			}
			if (!player || !player.isIn()) return;
			if (player.storage && player.storage.xlcj_cm_gf_stat) {
				player.storage.xlcj_cm_gf_stat.bajianUsed += 1;
			}
			var cost = (card && card.storage && card.storage.xlcj_cm_bajian_cost) || 'jin';
			if (cost == 'hp') {
				var ph = (_status && _status.currentPhase) || 'global';
				var zq = game.xlcjEnsureCmZqStat(player, ph);
				zq.bloodBajianCount = (zq.bloodBajianCount || 0) + 1;
				player.loseHp(1);
			} else {
				player.removeMark('xlcj_jin', 1, false);
			}
			if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
		};

		// 烬·曹植 Helper：记录本回合是否发动过【酒诗】
		game.xlcjMarkCzJiushi = function (player) {
			if (!player) return;
			var ph = (_status && _status.currentPhase) || 'global';
			player.storage.xlcj_cz_js_phase = ph;
		};

		// 烬·曹植 Helper：统计本回合已使用【酒】的数量
		game.xlcjGetCzJiuUsed = function (player) {
			if (!player || typeof player.getHistory != 'function') return 0;
			return player.getHistory('useCard', function (evt) {
				return evt && evt.card && (evt.card.viewAs || evt.card.name) == 'jiu';
			}).length;
		};

		// 烬·曹植 Helper：随机获取一张基本牌（优先牌堆、次弃牌堆，兜底生成）
		game.xlcjGetRandomBasicCard = function () {
			var c = get.cardPile2(function (card) { return get.type(card) == 'basic'; });
			if (!c) c = get.discardPile(function (card) { return get.type(card) == 'basic'; });
			if (c) return c;
			var pool = ['sha', 'shan', 'tao', 'jiu'];
			var pick = pool[Math.floor(Math.random() * pool.length)];
			return game.createCard2(pick, 'heart', 7);
		};

		// 烬·曹植 Helper：在【作笺·挥毫落纸】确认出牌瞬间扣费并标记强中/附加封锁
		game.xlcjPayCzZuojian = function (player, card) {
			if (card) {
				if (!card.storage) card.storage = {};
				card.storage.xlcj_cz_huihao = true;
			}
			if (!player || !player.isIn()) return;
			var cost = (card && card.storage && card.storage.xlcj_cz_huihao_cost) || 'jin';
			if (cost == 'jiushi') {
				player.removeMark('xlcj_jiushi', 2, false);
			} else {
				player.removeMark('xlcj_jin', 1, false);
			}
			if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
		};

		if (!window.__xlcjErrorHooked) {
			window.__xlcjErrorHooked = true;
			window.addEventListener('error', function (e) {
				bzDiag('WINDOW-ERROR: ' + (e && e.message) + ' @ ' + (e && e.filename) + ':' + (e && e.lineno));
			});
		}

		// 阵亡双语音随机切换 & 胜利/MVP 结算语音挂载（覆盖星落成烬全系列六将）
		if (!window.__xlcjAudioHooked && typeof game.playAudio == 'function') {
			window.__xlcjAudioHooked = true;
			var origPlayAudio = game.playAudio;
			game.playAudio = function () {
				var args = Array.prototype.slice.call(arguments);
				if (args.length === 1 && typeof args[0] == 'string') {
					var m = args[0].match(/^\.\.\/extension\/星落成烬\/(die_xlcj_[a-z]+)1\.mp3$/);
					if (m) {
						args[0] = '../extension/星落成烬/' + m[1] + (Math.random() < 0.5 ? 1 : 2) + '.mp3';
					}
				}
				return origPlayAudio.apply(this, args);
			};
		}
		if (!window.__xlcjOverHooked && typeof game.over == 'function') {
			window.__xlcjOverHooked = true;
			var origOver = game.over;
			game.over = function (result) {
				var ret = origOver.apply(this, arguments);
				try {
					if (result === true && lib.config && lib.config.background_speak && game.me) {
						var winMap = {
							xlcj_jiangwei: 'win_xlcj_jiangwei',
							xlcj_weiyan: 'win_xlcj_weiyan',
							xlcj_zhugeliang: 'win_xlcj_zhugeliang',
							xlcj_liubei: 'win_xlcj_liubei',
							xlcj_caomao: 'win_xlcj_caomao',
							xlcj_caozhi: 'win_xlcj_caozhi',
						};
						var winPrefix = winMap[game.me.name] || winMap[game.me.name1] || winMap[game.me.name2];
						if (winPrefix) {
							game.playAudio('..', 'extension', '星落成烬', winPrefix + (Math.random() < 0.5 ? 1 : 2));
						}
					}
				} catch (e) { }
				return ret;
			};
		}

		return {
			name: '星落成烬',
			editable: false,
			package: {
				author: 'tangyeyu',
				intro: '自制扩展包「星落成烬」。收录武将：烬·姜维、烬·魏延、烬·诸葛亮、烬·刘备、烬·曹髦、烬·曹植。',
			},

			precontent: function () {
				game.import('character', function () {
					return {
						name: 'xingluochengjin',

						character: {
							// 烬·姜维：初始仅携带 烬攫 / 绝途 / 燃灰；【九伐】由累计 9 个「烬」解锁后动态授予
							xlcj_jiangwei: [
								'male',
								'shu',
								4,
								['xlcj_jw_jinjue', 'xlcj_jw_juetu', 'xlcj_jw_ranhui'],
								['ext:星落成烬/xlcj_jiangwei.jpg', 'die:ext:星落成烬/die_xlcj_jiangwei1.mp3'],
							],
							// 烬·魏延：4 血 4 上限，初始携带 烬攫 / 焚栈 / 镇远 / 残焰 / 烈斩
							xlcj_weiyan: [
								'male',
								'shu',
								4,
								['xlcj_wy_jinjue', 'xlcj_wy_fenzhan', 'xlcj_wy_zhenyuan', 'xlcj_wy_canyan', 'xlcj_wy_liezhan'],
								['ext:星落成烬/xlcj_weiyan.jpg', 'die:ext:星落成烬/die_xlcj_weiyan1.mp3'],
							],
							// 烬·诸葛亮：4 血 7 上限，初始携带 烬攫 / 禳星 / 经天 / 星律；形态专属技与里程碑子技能动态挂载
							xlcj_zhugeliang: [
								'male',
								'shu',
								'4/7',
								['xlcj_zgl_jinjue', 'xlcj_zgl_rangxing', 'xlcj_zgl_jingtian', 'xlcj_zgl_xinglv'],
								['ext:星落成烬/xlcj_zhugeliang.jpg', 'die:ext:星落成烬/die_xlcj_zhugeliang1.mp3'],
							],
							// 烬·刘备：4 血 5 上限，初始携带 烬攫 / 携民 / 薪德 / 昭烈；【龙怒】由累计 9 个「烬」解锁后动态授予
							xlcj_liubei: [
								'male',
								'shu',
								'4/5',
								['xlcj_lb_jinjue', 'xlcj_lb_xiemin', 'xlcj_lb_xinde', 'xlcj_lb_zhaolie'],
								['ext:星落成烬/xlcj_liubei.jpg', 'die:ext:星落成烬/die_xlcj_liubei1.mp3'],
							],
							// 烬·曹髦：4 血 4 上限，初始携带 烬攫 / 孤锋 / 斩阙；【血辇】由累计 9 个「烬」解锁后动态授予
							xlcj_caomao: [
								'male',
								'wei',
								4,
								['xlcj_cm_jinjue', 'xlcj_cm_gufeng', 'xlcj_cm_zhanque'],
								['ext:星落成烬/xlcj_caomao.jpg', 'die:ext:星落成烬/die_xlcj_caomao1.mp3'],
							],
							// 烬·曹植：1 血 5 上限，初始携带 烬攫 / 酒诗 / 醉墨；【作笺】由累计 9 个「烬」解锁后动态授予
							xlcj_caozhi: [
								'male',
								'wei',
								'1/5',
								['xlcj_cz_jinjue', 'xlcj_cz_jiushi', 'xlcj_cz_zuimo'],
								['ext:星落成烬/xlcj_caozhi.jpg', 'die:ext:星落成烬/die_xlcj_caozhi1.mp3'],
							],
						},

						characterIntro: {
							xlcj_jiangwei: '烬·姜维（蜀 · 4 血）。<br>烬攫：锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。本局累计获得「烬」首次达到 2/4/7/9 个时依次触发：2 个摸三张牌；4 个出牌阶段使用【杀】次数上限 +1 且每回合首张【杀】无距离限制；7 个当前回合结束后立即执行一个额外回合；9 个获得技能【九伐】。<br>绝途：当你使用【杀】时，可选择任意项：1. 本轮手牌上限 -1，此【杀】额外指定一个目标；2. 失去 1 点体力，结算中每造成 1 点伤害摸一张牌，结算结束后若造成过伤害可弃两张牌回复 1 点体力。每轮限一次，濒死时可弃置所有手牌将体力调整至 1 点。<br>燃灰：出牌阶段限 X 次（X 为已损失体力值且至少为 1），可执行：1. 移去 2 个「烬」，视为使用任意一张基本牌；2. 移去 1 个「烬」，将手牌或装备区一张牌当作任意普通锦囊牌使用；3. 每轮限一次，将体力上限调整至 1 并获得 4 个「烬」。<br>（衍生技）九伐：限定技，任意角色回合开始前，可连续视为对其使用至多 1+X 张无距离与次数限制的【火杀】（每张后若有手牌须弃一张）。',
							xlcj_weiyan: '烬·魏延（蜀 · 4 血）。<br>烬攫：锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。本局累计获得「烬」首次达到 2/4/7/9 个时依次触发：2 个摸三张牌；4 个出牌阶段使用【杀】次数上限 +1 且无距离限制，且每回合前 X 张造伤【杀】回复等量体力（X 为当前已损失体力值 - 1）；7 个当前回合结束后立即执行一个额外回合；9 个增加 1 点体力上限并回复 1 点体力且重置【焚栈】。<br>焚栈：限定技，回合开始时可失去 1 至当前体力值点体力（X），本回合出【杀】次数上限 +X、前 X 张【杀】伤害 +1 且不可被响应、首张造伤【杀】回复等量体力，且前 X 次造伤后可弃置受伤角色至多等量牌或摸等量牌。<br>镇远：每名角色每回合限一次，成为其他角色使用牌的目标时可移去 1 个「烬」令此牌无效，结算结束后若仍在弃牌堆则获得之。<br>残焰：濒死时若体力上限大于 2，可失去 2 点上限回复至 1 体力并获 1 个「残」；回合开始或结束时可失去 1 点体力换加 1 点上限并移去「残」。<br>烈斩：每回合限两次，当你需要使用或打出【杀】时，可失去 1 点体力，视为无距离限制使用或打出一张任意属性的【杀】。',
							xlcj_zhugeliang: '烬·诸葛亮（蜀 · 4/7 血）。<br>烬攫：锁定技，受 1 点伤害、失 1 点体力或体力上限变化得 1「烬」，累计 2/4/6/7/9 依次触发：摸两牌并检索锦囊 / 手牌上限+2且锦囊无距、用锦囊摸牌(限2次) / 杀与普通伤害锦囊不可响应且每回合首伤令他人横置或弃1牌 / 额外回合且回合开始回 1 血摸 1 牌 / 永久双开【北伐】【八阵】且每轮开始回 1 血。<br>禳星：回合结束上限大于 4 失 1 上限观顶 X 牌弃任意至多拿 1 牌排序，否则观 3 至多拿 1 牌，未拿牌则回 1 血；出牌阶段限一次可失 1 血（上限大于 4 可选失 1 上限）摸 2 牌并重置形态专属技次数。<br>经天：开局及每轮切换【北伐】（杀+1/首杀或锦囊多指与增伤+专属【天雷】）或【八阵】（八卦/耗烬改红桃/空城扣「阵」收回回血+专属【奇门】），9「烬」双开。<br>星律：锁定技，免疫封印与延时锦囊，对本轮未受伤、未失体力且上限未变的角色无视防具、响应闪/无懈须弃牌否则你摸牌、出牌阶段压血威慑。',
							xlcj_liubei: '烬·刘备（蜀 · 4/5 血）。<br>烬攫：锁定技，受 1 伤、失 1 血或体力上限变化得 1「烬」，累计 2/4/7/9 依次触发：摸三张牌 / 出【杀】上限+1且每回合前 X 张基本牌或普通锦囊牌结算执行两次（X 为已损体力，至少 1 且至多 2） / 当前回合结束后执行一个额外回合 / 获得技能【龙怒】并立即插入一个额外回合。<br>携民：锁定技，每名角色的回合限一次，场上任意角色成为牌的目标时，你可失去 1 点体力令此牌无效，然后选摸一张牌或结算后若仍在弃牌堆则获得之。<br>薪德：出牌阶段限两次，你可失去 1 点体力摸两张牌，并将任意张牌交给一名其他角色，交出至少两张牌时可视为无距离限制使用一张基本牌（每种牌名每回合限一次）。<br>昭烈：回合开始可耗 1「烬」回 1 血或失 1 血摸 3 牌；造伤时可改为火焰伤害；造伤后可摸 1 牌（每回合限当前体力且至多 3 次）；每回合前 Y 张【杀】或普通伤害锦囊无距且不可响应（Y 为已损体力且至多 2）。<br>（衍生技）龙怒：造伤时可得 1「烬」或耗 1「烬」令此伤害 +1；限定技，濒死时可弃置所有手牌（无手牌亦可），将体力回复至体力上限并摸两张牌。',
							xlcj_caomao: '烬·曹髦（魏 · 4 血 · 高联动爆发）。<br>烬攫：锁定技，受 1 伤、失 1 血或体力上限变化得 1「烬」，累计 2/4/7/9 依次触发：摸三张牌且对「裂」目标用牌无距离限制 / 出【杀】上限+1且对「裂」目标的【杀】与【决斗】不可被响应 / 当前回合结束后执行一个额外回合 / 获得技能【血辇】，回复 1 点体力并摸两张牌。每轮限一次，濒死时可移去 2 个「烬」回复 1 点体力并摸一张牌。<br>孤锋：判定阶段有牌可失 1 血或耗 1「烬」清判定区并摸一牌；出牌阶段各限一次可「淬锋」（失 1 血摸 3 牌并令至多两名其他角色获「裂」，已有「裂」改为横置并弃一牌）或「拔剑」（移去 1「烬」或失去 1 点体力［每回合失血限两次］，将红色手牌当无距无次【火杀】/【决斗】、黑色手牌当无距无次【雷杀】/【铁索连环】使用）；当你使用【铁索连环】指定其他角色为目标后，若其无「裂」则令其获「裂」。<br>斩阙：对「裂」或横置目标用牌无视防具；对「裂」目标造伤时可移去其「裂」二选一：裂甲（伤害 +1，已横置或本回合发动过逐锋改 +2，存活再弃其一牌）或逐锋（摸一牌、重置拔剑已用次数至多三次、可令一名其他角色横置且若其无「裂」同时令其获「裂」）；本回合你每累计移去 2 个「裂」标记，回复 1 点体力；杀死角色后回 1 血摸 2 牌并双重置淬锋与拔剑。<br>（衍生技）血辇：出牌阶段限一次，体力失至 1（已为 1 改耗 2「烬」），令所有其他角色获「裂」、双重置淬锋与拔剑，本回合拔剑无需转化手牌、逐锋重置上限失效且每移去一个「裂」摸一牌；回合结束若本回合移去至少 3 个「裂」或杀过人，体力回满。',
							xlcj_caozhi: '烬·曹植（魏 · 1/5 血 · 饮酒成诗爆发）。<br>烬攫：锁定技，受 1 伤、失 1 血或上限变化得 1「烬」，累计 2/4/7/9 依次触发：摸三张牌且此后回合开始随机获得一张基本牌 / 使用基本牌后摸一牌且用【酒】后本回合下一张非【酒】牌无距离和次数限制 / 当前回合结束后执行额外回合 / 获得技能【作笺】，回复 1 点体力并摸两张牌。<br>酒诗：每轮开始获得一张【酒】；使用【酒】无次数限制，场上有角色使用【酒】后你摸一牌并获 1「酒诗」标记；使用【杀】时可移去 1 个「酒诗」无距无次，或移去 2 个「酒诗」无距无次且不可被响应；每轮限一次濒死可视为使用【酒】；每回合限一次出牌阶段可失 1 血、失 1 上限或耗 1「烬」视为使用【酒】。<br>醉墨：开局将 5 张专属普通锦囊【笺】与 10 张【酒】洗入牌堆；锁定技，其他角色不能对你使用【笺】，且其他角色使用【酒】后的下一张非【酒】牌不能指定你为目标；锁定技，手牌上限 +（已损体力 + 「酒诗」标记数）；出牌阶段限一次可耗 2「酒诗」或弃 2 牌检索【笺】（无则摸 2 张【酒】）。<br>（衍生技）作笺：出牌阶段限两次，耗 1「烬」或 2「酒诗」视为使用无距且不可响应的【笺】，并可令其他目标本回合不能使用/打出手牌或所有技能失效；你使用【笺】时可同时执行「赋诗」与「讨逆」且分别指定目标，本回合每用过一张【酒】额外摸牌与火伤各 +1（至多 +2）。',
						},

						translate: {
							xingluochengjin_character_config: '星落成烬',
							xlcj_jiangwei: '烬·姜维',
							xlcj_weiyan: '烬·魏延',
							xlcj_zhugeliang: '烬·诸葛亮',
							xlcj_liubei: '烬·刘备',
							xlcj_caomao: '烬·曹髦',
							xlcj_caozhi: '烬·曹植',

							xlcj_jw_jinjue: '烬攫',
							xlcj_jw_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：2 个：摸三张牌；4 个：出牌阶段使用【杀】的次数上限 +1，且你每回合使用的第一张【杀】无距离限制；7 个：当前回合结束后，你立即执行一个额外的回合；9 个：你获得限定技【九伐】（任意角色的回合开始前，可视为对其连续使用至多 1+X 次无距离次数限制的【火杀】，每次后若有手牌弃置一张，X 为当前「烬」数）。',

							xlcj_jw_mile4_mod: '烬攫·破阵',
							xlcj_jw_mile4_mod_info: '你于出牌阶段使用【杀】的次数上限 +1，且每回合使用的第一张【杀】无距离限制。',

							xlcj_jw_jiufa: '九伐',
							xlcj_jw_jiufa_info: '限定技，任意一名角色的回合开始前，你可以视为对其使用一张无距离限制且不计入次数限制的【火杀】，若你有手牌则你弃置一张手牌，然后你重复此流程 X 次（共计至多 1+X 次，X 为你发动此技能时拥有的「烬」标记数量；若该角色已阵亡则终止）。',

							xlcj_jw_juetu: '绝途',
							xlcj_jw_juetu_info: '当你使用【杀】时，你可以选择任意项执行：1. 令你本轮手牌上限 -1，此【杀】额外指定一个合法目标；2. 失去 1 点体力，此【杀】结算中每造成 1 点伤害你摸一张牌，且此【杀】结算结束后若造成过伤害，你可以弃置两张牌并回复 1 点体力。<br>每轮限一次，当你处于濒死状态时，你可以弃置所有手牌（无手牌亦可发动），将体力调整至 1 点。',

							xlcj_jw_juetu_maxhand: '绝途·减限',
							xlcj_jw_juetu_maxhand_info: '本轮你的手牌上限减少相应点数。',
							xlcj_jw_juetu_draw: '绝途',
							xlcj_jw_juetu_draw_info: '绝途第 2 项造成的伤害摸牌结算。',
							xlcj_jw_juetu_recover: '绝途',
							xlcj_jw_juetu_recover_info: '绝途第 2 项造成伤害后可弃置两张牌回复 1 点体力。',
							xlcj_jw_juetu_dying: '绝途',
							xlcj_jw_juetu_dying_info: '每轮限一次，濒死时可弃置所有手牌并将体力调整至 1 点。',

							xlcj_jw_ranhui: '燃灰',
							xlcj_jw_ranhui_info: '出牌阶段限 X 次（X 为你当前已损失的体力值，且至少为 1），你可以选择一项执行：1. 移去两个「烬」标记，视为使用任意一张基本牌；2. 移去一个「烬」标记，将你手牌或装备区内的一张牌当作任意一张普通锦囊牌使用；3. 每轮限一次，将你的体力上限调整至 1，然后你获得四个「烬」标记。',

							xlcj_wy_jinjue: '烬攫',
							xlcj_wy_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：2 个：摸三张牌；4 个：出牌阶段使用【杀】的次数上限 +1 且使用【杀】无距离限制，当你使用【杀】造成伤害时，若此【杀】是你本回合前 X 张造成伤害的【杀】（X 为你当前已损失的体力值 - 1），你回复等量的体力；7 个：当前回合结束后，你立即执行一个额外的回合；9 个：增加 1 点体力上限并回复 1 点体力，且重置你的限定技【焚栈】。',

							xlcj_wy_mile4_mod: '烬攫·无距',
							xlcj_wy_mile4_mod_info: '你于出牌阶段使用【杀】的次数上限 +1 且使用【杀】无距离限制。',
							xlcj_wy_mile4_heal: '烬攫·嗜血',
							xlcj_wy_mile4_heal_info: '当你使用【杀】造成伤害时，若为本回合前 X 张造成伤害的【杀】（X 为已损失体力值 - 1），你回复等量体力。',

							xlcj_wy_fenzhan: '焚栈',
							xlcj_wy_fenzhan_info: '限定技，回合开始时，你可以失去 1 至你当前体力值点体力（记作 X）：1. 本回合你出牌阶段使用【杀】的次数上限 +X，且你本回合使用的前 X 张【杀】造成的伤害 +1 且不可被响应；2. 本回合你首次使用【杀】造成伤害时，你回复等量的体力（可与【烬攫】效果叠加）；3. 本回合你前 X 次造成伤害后，你可以选择一项：弃置受伤角色至多等量的牌（不足则全弃），或摸等量的牌。',
							xlcj_wy_fenzhan_mod: '焚栈·极锋',
							xlcj_wy_fenzhan_mod_info: '本回合出牌阶段使用【杀】次数上限 +X。',
							xlcj_wy_fenzhan_buff: '焚栈',
							xlcj_wy_fenzhan_buff_info: '本回合前 X 张【杀】伤害 +1 且不可被响应、首张造伤【杀】吸血、前 X 次造伤后可弃目标牌或摸等量牌。',

							xlcj_wy_zhenyuan: '镇远',
							xlcj_wy_zhenyuan_info: '每名角色每回合限一次，当你成为其他角色使用牌的目标时，若你有「烬」标记，你可以移去 1 个「烬」标记，令此牌无效（整张牌无效），然后此牌结算结束后若仍在弃牌堆，你获得之。',
							xlcj_wy_zhenyuan_collect: '镇远',
							xlcj_wy_zhenyuan_collect_info: '被【镇远】无效的牌结算结束后若仍在弃牌堆，你获得之。',

							xlcj_wy_canyan: '残焰',
							xlcj_wy_canyan_info: '当你处于濒死状态时，若你的体力上限大于 2，你可以失去 2 点体力上限，将体力回复至 1 点，然后你获得 1 个「残」标记。<br>回合开始时或回合结束时，若你拥有「残」标记，你可以失去 1 点体力，然后增加 1 点体力上限并移去此「残」标记。',
							xlcj_wy_canyan_redeem: '残焰',
							xlcj_wy_canyan_redeem_info: '回合开始或结束时可失去 1 点体力并移去 1 个「残」，增加 1 点体力上限。',

							xlcj_wy_liezhan: '烈斩',
							xlcj_wy_liezhan_info: '每回合限两次，当你需要使用或打出【杀】时，你可以失去 1 点体力，视为无距离限制使用或打出一张任意属性的【杀】。',
							xlcj_wy_liezhan_backup: '烈斩',
							xlcj_wy_liezhan_backup_info: '失去 1 点体力，视为无距离限制使用或打出所选属性的【杀】。',

							xlcj_jin: '烬',
							xlcj_jin_bg: '烬',
							xlcj_jin_info: '【星落成烬】系列核心标记，记录当前持有的「烬」数量与本局累计获得的「烬」数量。',

							xlcj_can: '残',
							xlcj_can_bg: '残',
							xlcj_can_info: '【残焰】标记：回合开始或结束时可失去 1 点体力，增加 1 点体力上限并移去此标记。',

							xlcj_zgl_jinjue: '烬攫',
							xlcj_zgl_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。你本局游戏首次累计获得以下数量的「烬」标记时，触发对应效果：2 个：摸两张牌并从牌堆或弃牌堆随机获得一张锦囊牌；4 个：手牌上限 +2，锦囊牌无距离限制，且使用锦囊牌后摸一张牌（每回合限两次）；6 个：你的【杀】和普通伤害类锦囊牌不可被响应，每回合首次造成伤害后可令一名其他角色横置或弃置一张牌；7 个：当前角色回合结束后立即执行一个额外回合，且该回合开始时回复 1 点体力并摸一张牌；9 个：永久同时开启【北伐】和【八阵】形态，此后每轮开始时回复 1 点体力。',
							xlcj_zgl_mile4_mod: '烬攫·隆中',
							xlcj_zgl_mile4_mod_info: '你的手牌上限 +2，你使用锦囊牌无距离限制。',
							xlcj_zgl_mile4_draw: '烬攫·智囊',
							xlcj_zgl_mile4_draw_info: '你使用锦囊牌后摸一张牌（每回合限两次）。',
							xlcj_zgl_mile6_buff: '烬攫·六出',
							xlcj_zgl_mile6_buff_info: '你的【杀】和普通伤害类锦囊牌不可被响应；你每回合首次造成伤害后，可令一名其他角色横置或弃置一张牌。',
							xlcj_zgl_mile7_bonus: '烬攫·七星',
							xlcj_zgl_mile7_bonus_info: '额外回合开始时回复 1 点体力并摸一张牌。',
							xlcj_zgl_mile9_round: '烬攫·星落',
							xlcj_zgl_mile9_round_info: '每轮开始时回复 1 点体力。',

							xlcj_zgl_rangxing: '禳星',
							xlcj_zgl_rangxing_info: '锁定技，你的回合结束时，若你的体力上限大于 4，你失去 1 点体力上限，然后观看牌堆顶 X 张牌（X 为你当前体力上限），将其中任意张牌置入弃牌堆，可获得其中至多一张牌，其余牌以任意顺序置于牌堆顶或牌堆底；若你的体力上限不大于 4，改为观看牌堆顶 3 张牌，可获得其中至多一张牌，其余牌以任意顺序置于牌堆顶或牌堆底；若你未以此法获得牌，你回复 1 点体力。<br>出牌阶段限一次，你可以失去 1 点体力（若你的体力上限大于 4，也可改为失去 1 点体力上限），摸两张牌，然后重置你当前形态专属技能的已用次数。',
							xlcj_zgl_rangxing_end: '禳星',
							xlcj_zgl_rangxing_end_info: '回合结束时结算【禳星】降上限、观星拿牌或回血。',

							xlcj_zgl_jingtian: '经天',
							xlcj_zgl_jingtian_bg: '经天',
							xlcj_zgl_jingtian_info: '游戏开始时及每轮开始时，若你本局累计获得的「烬」标记不足 9 个，你须选择切换至【北伐】或【八阵】形态（累计达到 9 个后双形态永久同时生效）。<br>【北伐】：出牌阶段使用【杀】次数上限 +1，每回合首次使用【杀】或普通锦囊牌可额外指定一个合法目标，每回合首张【杀】或普通伤害类锦囊牌伤害 +1，获得技能【天雷】。<br>【八阵】：无防具视为装备【八卦阵】，判定前可耗 1「烬」改红桃，无手牌时不能成为其他角色使用牌的目标，回合结束可扣手牌置「阵」至下回合开始收回（收回至少两张时回复 1 点体力），获得技能【奇门】。',
							xlcj_zgl_beifa_mod: '北伐·破军',
							xlcj_zgl_beifa_mod_info: '出牌阶段你使用【杀】的次数上限 +1。',
							xlcj_zgl_beifa_buff: '北伐',
							xlcj_zgl_beifa_buff_info: '每回合首次使用【杀】或普通锦囊牌可额外指定一个合法目标；每回合首张【杀】或普通伤害类锦囊牌造成的伤害 +1。',
							xlcj_zgl_tianlei: '天雷',
							xlcj_zgl_tianlei_info: '出牌阶段限两次，你可以选择一项：1. 弃置一张牌、失去 1 点体力或消耗 1 个「烬」标记，对一名其他角色造成 1 点火焰伤害或雷电伤害，若其未横置则令其横置，若其已横置则你摸一张牌；2. 消耗 1 个「烬」标记，将一张手牌当任意一张普通锦囊牌或属性【杀】使用（无次数限制）。',

							xlcj_zgl_bazhen_equip: '八阵',
							xlcj_zgl_bazhen_equip_info: '锁定技，若你的装备区没有防具牌，视为你装备着【八卦阵】；你的判定牌生效前，你可以消耗 1 个「烬」标记令此次判定结果视为红桃。',
							xlcj_zgl_bazhen_judge: '八阵·改判',
							xlcj_zgl_bazhen_judge_info: '你的判定牌生效前，可消耗 1 个「烬」标记令此次判定结果视为红桃。',
							xlcj_zgl_kongcheng: '空城',
							xlcj_zgl_kongcheng_info: '锁定技，当你没有手牌时，你不能成为其他角色使用牌的目标。你的回合结束时，你可以将任意张手牌扣置于武将牌上称为「阵」；你的回合开始时，收回所有「阵」，若不少于两张，你回复 1 点体力。',
							xlcj_zgl_kongcheng_store: '空城·布阵',
							xlcj_zgl_kongcheng_store_info: '回合结束时可将任意张手牌扣置于武将牌上称为「阵」。',
							xlcj_zgl_kongcheng_return: '空城·收阵',
							xlcj_zgl_kongcheng_return_info: '回合开始时收回所有「阵」，若不少于两张则回复 1 点体力。',
							xlcj_zgl_zhen: '阵',
							xlcj_zgl_zhen_bg: '阵',
							xlcj_zgl_zhen_info: '扣置于烬·诸葛亮武将牌上的手牌，将于其下回合开始时收回手牌。',

							xlcj_zgl_qimen: '奇门',
							xlcj_zgl_qimen_info: '出牌阶段限一次，你可以消耗 1 个「烬」标记选择一名其他角色，令其横置且所有非锁定技失效直到其下回合结束，若其手牌数大于你，其须弃置一张牌。<br>每名其他角色的回合限一次，当你成为其使用牌的目标时，你可以令此牌对你无效，然后摸一张牌或回复 1 点体力。',
							xlcj_zgl_qimen_def: '奇门',
							xlcj_zgl_qimen_def_info: '每名其他角色的回合限一次，当你成为其使用牌的目标时，你可以令此牌对你无效，然后摸一张牌或回复 1 点体力。',

							xlcj_zgl_xinglv: '星律',
							xlcj_zgl_xinglv_info: '锁定技，你的技能免疫封印与失效，你不能成为延时类锦囊牌的目标，且你的判定阶段开始前，弃置你判定区内的所有牌并跳过此阶段。对于本轮未受到过伤害、未失去过体力且体力上限未发生过变化的其他角色：1. 你对其使用牌无视防具；其响应你的牌而使用或打出【闪】或【无懈可击】后，须弃置一张牌，否则你摸一张牌；2. 其出牌阶段开始时，若其体力值不小于你，其须选择一项：失去 1 点体力，或本回合对你造成的伤害 -1。',
							xlcj_zgl_xinglv_track: '星律·录命',
							xlcj_zgl_xinglv_track_info: '记录角色本轮是否受到过伤害、失去过体力或体力上限发生变化。',
							xlcj_zgl_xinglv_delay: '星律·破厄',
							xlcj_zgl_xinglv_delay_info: '判定阶段开始前弃置判定区所有牌并跳过判定阶段。',
							xlcj_zgl_xinglv_unequip: '星律·破障',
							xlcj_zgl_xinglv_unequip_info: '对受【星律】压制的目标使用牌时无视其防具。',
							xlcj_zgl_unequip_mark: '星律·破甲',
							xlcj_zgl_unequip_mark_info: '结算此牌时防具失效。',
							xlcj_zgl_xinglv_respond: '星律·严苛',
							xlcj_zgl_xinglv_respond_info: '受【星律】压制的角色响应你的牌使用或打出【闪】或【无懈可击】后，须弃置一张牌，否则你摸一张牌。',
							xlcj_zgl_xinglv_deter: '星律·慑心',
							xlcj_zgl_xinglv_deter_info: '受【星律】压制的角色出牌阶段开始时若体力值不小于你，须选择失去 1 点体力，或本回合对你伤害 -1。',
							xlcj_zgl_xinglv_weak: '星律·慑压',
							xlcj_zgl_xinglv_weak_info: '本回合对烬·诸葛亮造成的伤害 -1。',

							xlcj_lb_jinjue: '烬攫',
							xlcj_lb_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次触发对应效果：2 个：摸三张牌；4 个：出牌阶段使用【杀】的次数上限 +1，且你每回合使用的前 X 张基本牌或普通锦囊牌指定目标后结算执行两次（X 为你已损失体力值，至少为 1 且至多为 2）；7 个：当前角色的回合结束后，你立即执行一个额外的回合；9 个：你获得技能【龙怒】，然后你立即插入一个额外的回合。',
							xlcj_lb_mile4_mod: '烬攫·昭武',
							xlcj_lb_mile4_mod_info: '你于出牌阶段使用【杀】的次数上限 +1。',
							xlcj_lb_mile4_double: '烬攫·双决',
							xlcj_lb_mile4_double_info: '你每回合使用的前 X 张基本牌或普通锦囊牌指定目标后额外结算一次（X 为你已损失体力值，至少为 1 且至多为 2）。',
							xlcj_lb_xiemin: '携民',
							xlcj_lb_xiemin_info: '锁定技，每名角色的回合限一次，当场上任意角色成为牌的目标时，你可以失去 1 点体力，令此牌无效，然后你选择一项：1. 摸一张牌；2. 此牌结算结束后若仍在弃牌堆，你获得之。',
							xlcj_lb_xiemin_collect: '携民·收',
							xlcj_lb_xiemin_collect_info: '被【携民】无效的牌结算结束后若仍在弃牌堆，你获得之。',
							xlcj_lb_xinde: '薪德',
							xlcj_lb_xinde_info: '出牌阶段限两次，你可以失去 1 点体力并摸两张牌，然后你可以将任意张牌交给一名其他角色；若你以此法交出了至少两张牌，你可以视为使用一张基本牌（无距离限制，每种牌名每回合限一次）。',
							xlcj_lb_zhaolie: '昭烈',
							xlcj_lb_zhaolie_info: '回合开始时，你可以选择一项执行：1. 移去 1 个「烬」标记并回复 1 点体力；2. 失去 1 点体力并摸三张牌。<br>当你造成伤害时，你可以将此伤害改为火焰伤害；当你造成伤害后，你可以摸一张牌（每回合限 X 次，X 为你当前体力值且至多为 3）；你每回合使用的前 Y 张【杀】或普通伤害类锦囊牌无距离限制且不可被响应（Y 为你已损失体力值且至多为 2）。',
							xlcj_lb_zhaolie_fire: '昭烈·炽炎',
							xlcj_lb_zhaolie_fire_info: '当你造成伤害时，你可以将此伤害改为火焰伤害。',
							xlcj_lb_zhaolie_draw: '昭烈·励军',
							xlcj_lb_zhaolie_draw_info: '当你造成伤害后，你可以摸一张牌（每回合限 X 次，X 为你当前体力值且至多为 3）。',
							xlcj_lb_zhaolie_buff: '昭烈·锐锋',
							xlcj_lb_zhaolie_buff_info: '你每回合使用的前 Y 张【杀】或普通伤害类锦囊牌无距离限制且不可被响应（Y 为你已损失体力值且至多为 2）。',
							xlcj_lb_longnu: '龙怒',
							xlcj_lb_longnu_info: '当你造成伤害时，你可以选择一项：1. 获得 1 个「烬」标记；2. 移去 1 个「烬」标记，令此伤害 +1。<br>限定技，当你处于濒死状态时，你可以弃置所有手牌（无手牌亦可），将体力值回复至体力上限并摸两张牌。',
							xlcj_lb_longnu_dying: '龙怒·浴火',
							xlcj_lb_longnu_dying_info: '限定技，当你处于濒死状态时，你可以弃置所有手牌（无手牌亦可），将体力值回复至体力上限并摸两张牌。',

							xlcj_lie: '裂',
							xlcj_lie_bg: '裂',
							xlcj_lie_info: '烬·曹髦【孤锋】/【血辇】标记：烬·曹髦对其使用牌无视防具，且对其造成伤害时可移去此标记触发「裂甲」增伤或「逐锋」重置拔剑。',

							xlcj_cm_jinjue: '烬攫',
							xlcj_cm_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次触发对应效果：2 个：摸三张牌，且你对有「裂」标记的角色使用牌无距离限制；4 个：出牌阶段使用【杀】的次数上限 +1，且你对有「裂」标记的角色使用的【杀】和【决斗】不可被响应；7 个：当前角色的回合结束后，你立即执行一个额外的回合；9 个：获得技能【血辇】，回复 1 点体力并摸两张牌。<br>每轮限一次，当你处于濒死状态时，你可以移去 2 个「烬」标记，回复 1 点体力并摸一张牌。',
							xlcj_cm_jinjue_save: '烬攫·燃续',
							xlcj_cm_jinjue_save_info: '每轮限一次，当你处于濒死状态时，可以移去 2 个「烬」标记，回复 1 点体力并摸一张牌。',
							xlcj_cm_mile2_mod: '烬攫·破距',
							xlcj_cm_mile2_mod_info: '你对有「裂」标记的角色使用牌无距离限制。',
							xlcj_cm_mile4_mod: '烬攫·极锋',
							xlcj_cm_mile4_mod_info: '出牌阶段你使用【杀】的次数上限 +1。',
							xlcj_cm_mile4_hit: '烬攫·强袭',
							xlcj_cm_mile4_hit_info: '你对有「裂」标记的角色使用的【杀】和【决斗】不可被响应。',

							xlcj_cm_gufeng: '孤锋',
							xlcj_cm_gufeng_info: '破枷：判定阶段开始时，若你的判定区里有牌，你可以失去 1 点体力或移去 1 个「烬」标记，弃置你判定区里的所有牌并摸一张牌。<br>淬锋：出牌阶段限一次，你可以失去 1 点体力并摸三张牌，然后选择至多两名其他角色，令其获得「裂」标记（若其已有「裂」标记，改为令其横置并弃置其一张牌）。<br>拔剑：出牌阶段限一次，你可以移去 1 个「烬」标记或失去 1 点体力（每回合以此法失去体力限两次），选择一张手牌，若为红色则当作无距离和次数限制的【火杀】或【决斗】使用，若为黑色则当作无距离和次数限制的【雷杀】或【铁索连环】使用。<br>铁索：当你使用【铁索连环】指定其他角色为目标后，若其没有「裂」标记，令其获得「裂」标记。',
							xlcj_cm_gufeng_pojia: '孤锋·破枷',
							xlcj_cm_gufeng_pojia_info: '判定阶段开始时，若判定区里有牌，可失去 1 点体力或移去 1 个「烬」标记，弃置判定区所有牌并摸一张牌。',
							xlcj_cm_gufeng_cuifeng: '淬锋',
							xlcj_cm_gufeng_cuifeng_info: '出牌阶段限一次，失去 1 点体力并摸三张牌，然后选择至多两名其他角色，令其获得「裂」标记（已有「裂」则改为横置并弃置其一张牌）。',
							xlcj_cm_gufeng_bajian: '拔剑',
							xlcj_cm_gufeng_bajian_info: '出牌阶段限一次，移去 1 个「烬」标记或失去 1 点体力（每回合以此法失血限两次），选择一张手牌（血辇超频时免手牌），红色当作无距无次【火杀】或【决斗】、黑色当作无距无次【雷杀】或【铁索连环】使用。',
							xlcj_cm_gufeng_tiesuo: '孤锋·铁索',
							xlcj_cm_gufeng_tiesuo_info: '当你使用【铁索连环】指定其他角色为目标后，若其没有「裂」标记，令其获得「裂」标记。',

							xlcj_cm_zhanque: '斩阙',
							xlcj_cm_zhanque_info: '锁定技，你对有「裂」标记或已横置的角色使用牌无视防具。<br>当你对一名有「裂」标记的角色造成伤害时，你可以移去其「裂」标记并选择一项：1. 裂甲：令此伤害 +1（若其已横置或你本回合已发动过「逐锋」，改为 +2），然后若其存活，弃置其一张牌；2. 逐锋：摸一张牌，重置【孤锋】中「拔剑」本回合的已用次数（每回合至多以此法重置三次），然后你可以令一名其他角色横置，且若其没有「裂」标记，同时令其获得「裂」标记。<br>本回合你每累计移去 2 个「裂」标记，你回复 1 点体力。当你杀死一名角色后，你回复 1 点体力、摸两张牌，并同时重置【孤锋】中「淬锋」与「拔剑」本回合的已用次数。',
							xlcj_cm_zhanque_after: '斩阙·裂甲',
							xlcj_cm_zhanque_after_info: '触发「裂甲」造成伤害后若目标存活，弃置其一张牌。',
							xlcj_cm_zhanque_unequip: '斩阙·破甲',
							xlcj_cm_zhanque_unequip_info: '对有「裂」标记或已横置的角色使用牌时无视其防具。',
							xlcj_cm_unequip_mark: '斩阙·碎防',
							xlcj_cm_unequip_mark_info: '结算此牌时防具失效。',
							xlcj_cm_zhanque_die: '斩阙·斩将',
							xlcj_cm_zhanque_die_info: '杀死一名角色后，回复 1 点体力、摸两张牌，并同时重置【孤锋】中「淬锋」与「拔剑」本回合的已用次数。',

							xlcj_cm_xuenian: '血辇',
							xlcj_cm_xuenian_info: '出牌阶段限一次，你可以将体力失去至 1 点（若当前体力已为 1，改为移去 2 个「烬」标记）：1. 令所有其他角色获得「裂」标记；2. 立即重置【孤锋】中「淬锋」与「拔剑」本回合的已用次数；3. 本回合内，你发动「拔剑」无需转化手牌（直接视为使用【火杀】、【雷杀】、【决斗】或【铁索连环】），【斩阙】的「逐锋」重置次数上限失效，且你每移去一个「裂」标记便摸一张牌。<br>本回合结束时，若你本回合累计移去过至少 3 个「裂」标记或杀死过角色，你将体力回复至体力上限。',
							xlcj_cm_xuenian_end: '血辇·凯旋',
							xlcj_cm_xuenian_end_info: '血辇回合结束时，若本回合移去至少 3 个「裂」标记或杀死过角色，将体力回复至体力上限。',

							xlcj_jiushi: '酒诗',
							xlcj_jiushi_bg: '诗',
							xlcj_jiushi_info: '烬·曹植专属标记：增加手牌上限；使用【杀】时可移去 1 个无距无次、移去 2 个无距无次且强中；提升【笺】「赋诗」摸牌数（至多 5）；并可用于【寻笺】与【作笺】。',

							xlcj_cz_jinjue: '烬攫',
							xlcj_cz_jinjue_info: '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次触发对应效果：2 个：摸三张牌，此后你的回合开始时随机获得一张基本牌；4 个：当你使用基本牌后你摸一张牌，且当你使用【酒】后，你本回合使用的下一张非【酒】牌无距离和次数限制；7 个：当前角色的回合结束后，你立即执行一个额外的回合；9 个：获得技能【作笺】，回复 1 点体力并摸两张牌。',
							xlcj_cz_mile2_draw: '烬攫·得基',
							xlcj_cz_mile2_draw_info: '你的回合开始时，随机获得一张基本牌。',
							xlcj_cz_mile4_buff: '烬攫·畅饮',
							xlcj_cz_mile4_buff_info: '当你使用基本牌后摸一张牌；当你使用【酒】后，你本回合使用的下一张非【酒】牌无距离和次数限制。',
							xlcj_cz_mile4_next: '烬攫·乘兴',
							xlcj_cz_mile4_next_info: '你本回合使用的下一张非【酒】牌无距离和次数限制。',

							xlcj_cz_jiushi: '酒诗',
							xlcj_cz_jiushi_info: '每轮开始时，你从牌堆或弃牌堆获得一张【酒】（无则生成一张）。你使用【酒】无次数限制；场上有角色使用【酒】后，你摸一张牌并获得 1 个「酒诗」标记。<br>以诗催锋：当你使用【杀】时，可移去 1 个「酒诗」标记令此【杀】无距离和次数限制，或移去 2 个「酒诗」标记令此【杀】无距离、次数限制且不可被响应。<br>醉卧续命：每轮限一次，当你处于濒死状态时，你可以视为使用一张【酒】。<br>自斟燃烬：每回合限一次，出牌阶段你可以失去 1 点体力、失去 1 点体力上限（须大于 1）或移去 1 个「烬」标记，视为使用一张【酒】。',
							xlcj_cz_jiushi_round: '酒诗·赐酒',
							xlcj_cz_jiushi_round_info: '每轮开始时，获得一张【酒】。',
							xlcj_cz_jiushi_drink: '酒诗·成诗',
							xlcj_cz_jiushi_drink_info: '场上有角色使用【酒】后，你摸一张牌并获得 1 个「酒诗」标记。',
							xlcj_cz_jiushi_sha: '酒诗·催锋',
							xlcj_cz_jiushi_sha_info: '使用【杀】时可移去 1 个「酒诗」无距无次，或移去 2 个「酒诗」无距无次且不可响应。',
							xlcj_cz_jiushi_dying: '酒诗·醉卧',
							xlcj_cz_jiushi_dying_info: '每轮限一次，濒死时可视为使用一张【酒】。',
							xlcj_cz_jiushi_self: '自斟',
							xlcj_cz_jiushi_self_info: '每回合限一次，出牌阶段失去 1 点体力、失去 1 点体力上限（须大于 1）或移去 1 个「烬」，视为使用一张【酒】。',

							xlcj_cz_zuimo: '醉墨',
							xlcj_cz_zuimo_info: '开局注牌：游戏开始时，你将 5 张专属普通锦囊牌【笺】与 10 张【酒】洗入牌堆。<br>墨护孤身：锁定技，其他角色不能对你使用【笺】；其他角色使用【酒】后，其本回合使用的下一张非【酒】牌不能指定你为目标。<br>才高八斗：锁定技，你的手牌上限 +X（X 为你已损失的体力值 +「酒诗」标记数）。<br>寻笺：出牌阶段限一次，你可以移去 2 个「酒诗」标记或弃置两张牌，从牌堆、弃牌堆或其他角色手牌中检索获得一张【笺】（若全场无【笺】，改为获得两张【酒】）。',
							xlcj_cz_zuimo_init: '醉墨·注牌',
							xlcj_cz_zuimo_init_info: '游戏开始时，将 5 张【笺】与 10 张【酒】洗入牌堆。',
							xlcj_cz_zuimo_shield: '醉墨·墨护',
							xlcj_cz_zuimo_shield_info: '其他角色使用【酒】后，其本回合下一张非【酒】牌不能指定你为目标。',
							xlcj_cz_no_target: '墨护·禁指',
							xlcj_cz_no_target_info: '本回合使用的下一张非【酒】牌不能指定烬·曹植为目标。',
							xlcj_cz_zuimo_xunjian: '寻笺',
							xlcj_cz_zuimo_xunjian_info: '出牌阶段限一次，移去 2 个「酒诗」或弃置两张牌，检索获得一张【笺】（无则获得两张【酒】）。',

							xlcj_cz_zuojian: '作笺',
							xlcj_cz_zuojian_info: '挥毫落纸：出牌阶段限两次，你可以移去 1 个「烬」标记或 2 个「酒诗」标记，视为使用一张无距离限制且不可被响应的【笺】，并可为其他角色目标额外附加一项效果至本回合结束：1. 本回合不能使用或打出手牌；2. 本回合所有技能失效（免疫封印的技能除外）。<br>七步绝章：锁定技，当你使用【笺】时，你可以同时执行「赋诗」与「讨逆」且分别指定目标，且本回合你每使用过一张【酒】，此【笺】的摸牌数与「讨逆」伤害均额外 +1（至多各 +2）。',
							xlcj_cz_zuojian_hit: '作笺·强袭',
							xlcj_cz_zuojian_hit_info: '通过【作笺】视为使用的【笺】不可被响应。',
							xlcj_cz_ban_hand: '作笺·封手',
							xlcj_cz_ban_hand_info: '本回合不能使用或打出手牌。',
						},

						dynamicTranslate: {
							xlcj_jw_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸三张牌', '摸三张牌'],
									[4, '出牌阶段使用【杀】的次数上限 +1，且每回合首次使用【杀】无距离限制', '杀上限+1/首杀无距'],
									[7, '当前回合结束后立即执行一个额外回合', '额外回合'],
									[9, '获得技能【九伐】', '获得【九伐】'],
								]);
							},
							xlcj_wy_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限每次发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸三张牌', '摸三张牌'],
									[4, '出牌阶段使用【杀】次数上限 +1 且无距离限制，前 X 张造伤【杀】回等量体力', '杀+1无距/残血吸血'],
									[7, '当前回合结束后立即执行一个额外回合', '额外回合'],
									[9, '增加 1 点体力上限并回复 1 点体力，且重置【焚栈】', '上限+1回1/重置焚栈'],
								]);
							},
							xlcj_zgl_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。你本局游戏首次累计获得以下数量的「烬」标记时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸两张牌并检索一张锦囊牌', '摸2+检锦囊'],
									[4, '手牌上限 +2、锦囊无距、用锦囊摸牌（限2次）', '上限+2/锦囊无距/摸2'],
									[6, '杀与普通伤害锦囊强中，每回合首伤令他人横置或弃1牌', '强中/首伤控场'],
									[7, '额外回合且回合开始回 1 血摸 1 牌', '额外回合+回1摸1'],
									[9, '永久双开【北伐】【八阵】，每轮开始回 1 血', '双形态同开'],
								]);
							},
							xlcj_zgl_jingtian: function (player) {
								var st = player && player.storage ? player.storage.xlcj_zgl_stance : null;
								var tag = st == 'both'
									? '<span style="color:#ffd27d">【当前形态：北伐 + 八阵（双形态同开）】</span>'
									: (st == 'def'
										? '<span style="color:#7dd3fc">【当前形态：八阵（守势）】</span>'
										: (st == 'atk' ? '<span style="color:#ff8a65">【当前形态：北伐（攻势）】</span>' : '【当前形态：待选择】'));
								return tag + '<br>游戏开始时及每轮开始时，若本局累计「烬」不足 9 个，选择切换至【北伐】或【八阵】形态（满 9「烬」永久双开）。';
							},
							xlcj_lb_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸三张牌', '摸三张牌'],
									[4, '出杀上限 +1，每回合前 X 张基本/普通锦囊牌结算两次（X 为已损体力，1~2）', '杀+1/前X牌双结算'],
									[7, '当前回合结束后立即执行一个额外回合', '额外回合'],
									[9, '获得技能【龙怒】并立即插入一个额外回合', '龙怒+额外回合'],
								]);
							},
							xlcj_cm_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记（每轮限一次，濒死时可移去 2 个「烬」回 1 血摸 1 牌）。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸三张牌，对「裂」目标使用牌无距离限制', '摸3/对裂无距'],
									[4, '出杀上限 +1，对「裂」目标的杀与决斗不可响应', '杀+1/对裂强中'],
									[7, '当前回合结束后立即执行一个额外回合', '额外回合'],
									[9, '获得技能【血辇】，回复 1 点体力并摸两张牌', '血辇+回1摸2'],
								]);
							},
							xlcj_cm_gufeng: function (player) {
								var base = '破枷：判定阶段有牌可失1血或耗1「烬」弃判定区所有牌并摸一牌。淬锋：出牌阶段限一次，失1血摸三牌并令至多两名其他角色获「裂」（已有则横置并弃一牌）。拔剑：出牌阶段限一次，耗1「烬」或失1血（每回合失血限两次）将红牌当【火杀】/【决斗】、黑牌当【雷杀】/【铁索连环】无距无次使用。铁索：你使用【铁索连环】指定其他角色后若其无「裂」则令其获「裂」。';
								if (!player) return base;
								var ph = _status && _status.currentPhase;
								var pu = (_status && _status.event && typeof _status.event.getParent == 'function') ? _status.event.getParent('phaseUse') : null;
								var inXn = ph && player.storage && player.storage.xlcj_cm_xn_phase === ph;
								var st = player.storage && player.storage.xlcj_cm_gf_stat;
								var zq = player.storage && player.storage.xlcj_cm_zq_stat;
								var cfLeft = (st && pu && st.phase === pu) ? Math.max(0, 1 - st.cuifengUsed) : 1;
								var bjLeft = (st && pu && st.phase === pu) ? Math.max(0, 1 - st.bajianUsed) : 1;
								var hpLeft = (zq && ph && zq.phase === ph) ? Math.max(0, 2 - (zq.bloodBajianCount || 0)) : 2;
								var zfCnt = (zq && ph && zq.phase === ph) ? zq.zhufengCount : 0;
								var lrCnt = (zq && ph && zq.phase === ph) ? zq.lieRemoved : 0;
								var tag = inXn ? '<span style="color:#ffd27d">【血辇超频中：拔剑免手牌 · 逐锋无限 · 破裂摸1】</span><br>' : '';
								return tag + base + '<br><span style="color:#ff9966">本阶段剩余：淬锋 ' + cfLeft + ' 次｜拔剑 ' + bjLeft + ' 次｜血刃失血剩 ' + hpLeft + ' 次｜逐锋 ' + zfCnt + ' 次｜破裂 ' + lrCnt + ' 次</span>';
							},
							xlcj_cz_jinjue: function (player) {
								var base = '锁定技，每当你受到 1 点伤害、失去 1 点体力或体力上限发生变化时，你获得 1 个「烬」标记。当你本局游戏累计获得的「烬」标记数首次达到以下数值时，依次执行对应效果：';
								return game.xlcjFormatJinjueDesc(base, player, [
									[2, '摸三张牌，回合开始随机获得一张基本牌', '摸3/回合获基本'],
									[4, '用基本牌摸一牌，用酒后下张非酒牌无距无次', '基本摸1/酒后无距无次'],
									[7, '当前回合结束后立即执行一个额外回合', '额外回合'],
									[9, '获得技能【作笺】，回复 1 点体力并摸两张牌', '作笺+回1摸2'],
								]);
							},
							xlcj_cz_jiushi: function (player) {
								var base = '每轮开始获得一张【酒】；用【酒】无次数限制，场上有角色用【酒】后你摸一牌并获 1「酒诗」。使用【杀】可耗 1「酒诗」无距无次、耗 2「酒诗」兼强中；每轮限一次濒死视为用【酒】；每回合限一次可失血/失上限/耗烬视为用【酒】。';
								if (!player) return base;
								var js = player.countMark('xlcj_jiushi');
								var jiuUsed = game.xlcjGetCzJiuUsed(player);
								var handBonus = player.getDamagedHp() + js;
								return base + '<br><span style="color:#7dd3fc">当前「酒诗」：' + js + ' 个｜本回合已用【酒】：' + jiuUsed + ' 张｜【醉墨】手牌上限 +' + handBonus + '</span>';
							},
						},

						skill: {
							// ── 标记壳：当前持有「烬」与累计「烬」 ──
							xlcj_jin: {
								intro: {
									name: '烬',
									markcount: function (storage, player) {
										return player ? player.countMark('xlcj_jin') : 0;
									},
									content: function (storage, player) {
										var cur = player ? player.countMark('xlcj_jin') : 0;
										var total = (player && player.storage.xlcj_jin_total) || 0;
										return '当前拥有「烬」：' + cur + ' 个<br>本局累计获得：' + total + ' 个';
									},
								},
							},

							// ── 烬攫：锁定技，受伤害/失体力/上限变动获「烬」并触发 2/4/7/9 里程碑 ──
							xlcj_jw_jinjue: {
								audio: 'ext:星落成烬:3',
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									game.trySkillAudio('xlcj_jw_jinjue', player, true);
									game.xlcjApplyJin(player, gainNum);
								},
							},

							// ── 烬攫 4「烬」解锁 mod（绝不进武将 [3] 数组）──
							xlcj_jw_mile4_mod: {
								sub: true,
								charlotte: true,
								mod: {
									cardUsable: function (card, player, num) {
										if (typeof num != 'number') return num;
										if ((card.viewAs || card.name) == 'sha') return num + 1;
										return num;
									},
									targetInRange: function (card, player) {
										if ((card.viewAs || card.name) == 'sha' && player.getHistory('useCard', function (evt) {
											return evt.card && (evt.card.viewAs || evt.card.name) == 'sha';
										}).length == 0) {
											return true;
										}
									},
								},
							},

							// ── 九伐：累计 9「烬」动态解锁，不进武将初始 [3] ──
							xlcj_jw_jiufa: {
								audio: 'ext:星落成烬:3',
								limited: true,
								skillAnimation: true,
								animationColor: 'fire',
								mark: true,
								intro: { content: 'limited' },
								trigger: { global: 'phaseBefore' },
								logTarget: 'player',
								prompt: function (event, player) {
									return '九伐：是否视为对 ' + get.translation(event.player) + ' 连续使用至多 ' + (1 + player.countMark('xlcj_jin')) + ' 张【火杀】？';
								},
								filter: function (event, player) {
									if (player.storage.xlcj_jw_jiufa) return false;
									if (!event.player || !event.player.isIn()) return false;
									return player.canUse({ name: 'sha', nature: 'fire', isCard: true }, event.player, false);
								},
								check: function (event, player) {
									return get.attitude(player, event.player) < 0 && (player.countMark('xlcj_jin') >= 2 || event.player.hp <= 2);
								},
								content: function () {
									'step 0'
									player.awakenSkill('xlcj_jw_jiufa');
									player.storage.xlcj_jw_jiufa = true;
									event.target = trigger.player;
									event.maxCount = 1 + player.countMark('xlcj_jin');
									event.count = 0;
									if (game.xlcjVfx) game.xlcjVfx.starfall(player, '九伐中原', '连环火杀 · 至多 ' + event.maxCount + ' 击');
									'step 1'
									if (event.count >= event.maxCount || !player.isIn() || !event.target || !event.target.isIn() || !player.canUse({ name: 'sha', nature: 'fire', isCard: true }, event.target, false)) {
										event.finish();
										return;
									}
									event.count++;
									if (game.xlcjVfx) game.xlcjVfx.strike(player, event.target, 'fire');
									player.useCard({ name: 'sha', nature: 'fire', isCard: true }, event.target, 'xlcj_jw_jiufa', false);
									'step 2'
									if (player.isIn() && player.countCards('h') > 0) {
										player.chooseToDiscard('h', true, '九伐：弃置一张手牌');
									}
									'step 3'
									event.goto(1);
								},
								ai: {
									threaten: 2.2,
								},
							},

							// ── 绝途：用【杀】选任意项 + 濒死每轮限一次续命 ──
							xlcj_jw_juetu: {
								audio: 'ext:星落成烬:3',
								forced: false,
								direct: true,
								trigger: { player: 'useCard2' },
								group: ['xlcj_jw_juetu_draw', 'xlcj_jw_juetu_recover', 'xlcj_jw_juetu_dying'],
								filter: function (event) {
									return event.card && (event.card.viewAs || event.card.name) == 'sha';
								},
								content: function () {
									'step 0'
									var card = trigger.card;
									var targets = trigger.targets || [];
									var hasExtra = game.hasPlayer(function (current) {
										return !targets.contains(current) && lib.filter.targetEnabled2(card, player, current) && lib.filter.targetInRange(card, player, current);
									});
									var choices = [];
									if (hasExtra) choices.push('本轮手牌上限-1，此杀目标+1');
									choices.push('失去1点体力，伤摸牌且可弃2回1');
									if (hasExtra) choices.push('两项全选');
									choices.push('cancel2');
									player.chooseControl(choices).set('prompt', '绝途：是否选择任意项执行？').set('ai', function () {
										var p = _status.event.player;
										var ctrls = _status.event.controls;
										var trig = _status.event.getTrigger();
										var canMore = game.hasPlayer(function (cur) {
											return !trig.targets.contains(cur) && lib.filter.targetEnabled2(trig.card, p, cur) && lib.filter.targetInRange(trig.card, p, cur) && get.effect(cur, trig.card, p, p) > 0;
										});
										if (canMore && p.hp > 2 && ctrls.contains('两项全选')) return '两项全选';
										if (canMore && ctrls.contains('本轮手牌上限-1，此杀目标+1')) return '本轮手牌上限-1，此杀目标+1';
										if (p.hp > 2 || (p.hp > 1 && p.countCards('he') >= 2)) return '失去1点体力，伤摸牌且可弃2回1';
										return 'cancel2';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									event.doOpt1 = (result.control == '本轮手牌上限-1，此杀目标+1' || result.control == '两项全选');
									event.doOpt2 = (result.control == '失去1点体力，伤摸牌且可弃2回1' || result.control == '两项全选');
									if (event.doOpt1) {
										player.chooseTarget('绝途：为' + get.translation(trigger.card) + '额外指定一个合法目标', function (card, player, target) {
											var trig = _status.event.getTrigger();
											return !trig.targets.contains(target) && lib.filter.targetEnabled2(trig.card, player, target) && lib.filter.targetInRange(trig.card, player, target);
										}).set('ai', function (target) {
											var trig = _status.event.getTrigger();
											return get.effect(target, trig.card, _status.event.player, _status.event.player);
										});
									}
									'step 2'
									if (event.doOpt1) {
										if (result && result.bool && result.targets && result.targets.length) {
											game.trySkillAudio('xlcj_jw_juetu', player, true);
											if (!player.storage.xlcj_jw_juetu_mh || player.storage.xlcj_jw_juetu_mh.round !== game.roundNumber) {
												player.storage.xlcj_jw_juetu_mh = { round: game.roundNumber, num: 0 };
											}
											player.storage.xlcj_jw_juetu_mh.num += 1;
											if (!player.hasSkill('xlcj_jw_juetu_maxhand')) player.addSkill('xlcj_jw_juetu_maxhand');
											trigger.targets.push(result.targets[0]);
											player.line(result.targets[0], 'green');
											game.log(player, '发动【绝途】，本轮手牌上限 -1，为', trigger.card, '额外指定了目标', result.targets[0]);
										} else if (!event.doOpt2) {
											event.finish();
											return;
										}
									}
									'step 3'
									if (event.doOpt2) {
										game.trySkillAudio('xlcj_jw_juetu', player, true);
										trigger.xlcj_jw_juetu_eff2 = true;
										trigger.xlcj_jw_juetu_dmg = 0;
										player.loseHp(1);
									}
								},
							},

							// 绝途1 mod 子技能（动态挂载，不进 [3]）
							xlcj_jw_juetu_maxhand: {
								sub: true,
								charlotte: true,
								mod: {
									maxHandcard: function (player, num) {
										var mh = player.storage.xlcj_jw_juetu_mh;
										if (mh && mh.round === game.roundNumber && mh.num > 0) {
											return Math.max(0, num - mh.num);
										}
										return num;
									},
								},
							},

							// 绝途2：每造成 1 点伤害摸 1 张牌
							xlcj_jw_juetu_draw: {
								sub: true,
								forced: true,
								popup: false,
								trigger: { source: 'damageSource' },
								filter: function (event, player) {
									var uc = event.getParent('useCard');
									return Boolean(uc && uc.xlcj_jw_juetu_eff2 && uc.player == player && event.card == uc.card && (event.num || 0) > 0);
								},
								content: function () {
									'step 0'
									var uc = trigger.getParent('useCard');
									if (uc) uc.xlcj_jw_juetu_dmg = (uc.xlcj_jw_juetu_dmg || 0) + (trigger.num || 0);
									player.draw(trigger.num || 0);
								},
							},

							// 绝途2：结算结束后若造成过伤害，可弃两张牌回复 1 点体力
							xlcj_jw_juetu_recover: {
								sub: true,
								forced: false,
								direct: true,
								trigger: { player: 'useCardAfter' },
								filter: function (event, player) {
									return Boolean(event.xlcj_jw_juetu_eff2 && (event.xlcj_jw_juetu_dmg || 0) > 0 && player.countCards('he') >= 2 && player.isDamaged());
								},
								content: function () {
									'step 0'
									player.chooseToDiscard('he', 2, '绝途：是否弃置两张牌并回复 1 点体力？').set('ai', function (card) {
										var p = _status.event.player;
										if (p.hp <= 2 || p.countCards('he') >= 4) return 6 - get.value(card);
										return -1;
									});
									'step 1'
									if (result && result.bool) {
										player.logSkill('xlcj_jw_juetu');
										player.recover(1);
									}
								},
							},

							// 绝途濒死：每轮限一次，弃所有手牌（无手牌亦可）将体力调至 1
							xlcj_jw_juetu_dying: {
								sub: true,
								audio: 'xlcj_jw_juetu',
								roundUsable: 1,
								forced: false,
								trigger: { player: 'dying' },
								filter: function (event, player) {
									return player.hp <= 0;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									var hs = player.getCards('h');
									if (hs.length > 0) {
										player.discard(hs);
									}
									'step 1'
									if (player.hp < 1) {
										player.recover(1 - player.hp);
									}
								},
								ai: {
									save: true,
									result: {
										player: 5,
									},
								},
							},

							// ── 燃灰：出牌阶段限 X 次（X=已损体力且至少为1），三选一 ──
							xlcj_jw_ranhui: {
								audio: 'ext:星落成烬:3',
								enable: 'phaseUse',
								filter: function (event, player) {
									var phaseUse = event.getParent('phaseUse');
									if (!phaseUse) return false;
									var st = player.storage.xlcj_jw_ranhui_stat;
									var used = (st && st.phase === phaseUse) ? st.count : 0;
									var limit = Math.max(1, player.getDamagedHp());
									if (used >= limit) return false;
									if (player.storage.xlcj_jw_ranhui3_round !== game.roundNumber) return true;
									var marks = player.countMark('xlcj_jin');
									if (marks >= 2 && game.xlcjGetUsableCards(player, 'basic').length > 0) return true;
									if (marks >= 1 && player.countCards('he') > 0 && game.xlcjGetUsableCards(player, 'trick').length > 0) return true;
									return false;
								},
								content: function () {
									'step 0'
									var phaseUse = event.getParent('phaseUse');
									var st = player.storage.xlcj_jw_ranhui_stat;
									var used = (st && st.phase === phaseUse) ? st.count : 0;
									var limit = Math.max(1, player.getDamagedHp());
									var marks = player.countMark('xlcj_jin');
									var can1 = (marks >= 2 && game.xlcjGetUsableCards(player, 'basic').length > 0);
									var can2 = (marks >= 1 && player.countCards('he') > 0 && game.xlcjGetUsableCards(player, 'trick').length > 0);
									var can3 = (player.storage.xlcj_jw_ranhui3_round !== game.roundNumber);
									var opts = [];
									if (can1) opts.push('消耗2「烬」：视为使用任意基本牌');
									if (can2) opts.push('消耗1「烬」：区域牌当普通锦囊使用');
									if (can3) opts.push('体力上限调至1：获得4个「烬」');
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '燃灰：选择一项执行（本阶段剩余 ' + Math.max(0, limit - used) + ' 次）').set('ai', function () {
										var p = _status.event.player;
										var ctrls = _status.event.controls;
										if (ctrls.contains('消耗2「烬」：视为使用任意基本牌') && p.isDamaged() && p.hasValueTarget({ name: 'tao', isCard: true }, true, true)) {
											return '消耗2「烬」：视为使用任意基本牌';
										}
										if (ctrls.contains('消耗1「烬」：区域牌当普通锦囊使用') && p.hasValueTarget({ name: 'wuzhong', isCard: true }, true, true)) {
											return '消耗1「烬」：区域牌当普通锦囊使用';
										}
										if (ctrls.contains('体力上限调至1：获得4个「烬」') && (p.hp <= 2 || p.countMark('xlcj_jin') >= 4 || p.maxHp == 1)) {
											return '体力上限调至1：获得4个「烬」';
										}
										if (ctrls.contains('消耗1「烬」：区域牌当普通锦囊使用')) return '消耗1「烬」：区域牌当普通锦囊使用';
										if (ctrls.contains('消耗2「烬」：视为使用任意基本牌')) return '消耗2「烬」：视为使用任意基本牌';
										return 'cancel2';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									if (result.control == '体力上限调至1：获得4个「烬」') {
										game.xlcjConsumeRanhuiUse(player, event.getParent('phaseUse'));
										player.storage.xlcj_jw_ranhui3_round = game.roundNumber;
										event.ranhuiMode = 3;
										if (player.maxHp > 1) {
											player.loseMaxHp(player.maxHp - 1);
										}
									} else if (result.control == '消耗2「烬」：视为使用任意基本牌') {
										var blist = game.xlcjGetUsableCards(player, 'basic');
										if (!blist.length) {
											event.finish();
											return;
										}
										event.ranhuiMode = 1;
										player.chooseButton(['燃灰：选择要视为使用的基本牌（消耗2「烬」）', [blist, 'vcard']], false).set('ai', function (button) {
											return _status.event.player.getUseValue({ name: button.link[2], nature: button.link[3], isCard: true }, true, true);
										});
									} else {
										var tlist = game.xlcjGetUsableCards(player, 'trick');
										if (!tlist.length) {
											event.finish();
											return;
										}
										event.ranhuiMode = 2;
										player.chooseButton(['燃灰：选择要转化的普通锦囊牌（消耗1「烬」）', [tlist, 'vcard']], false).set('ai', function (button) {
											return _status.event.player.getUseValue({ name: button.link[2], nature: button.link[3], isCard: true }, true, true);
										});
									}
									'step 2'
									if (event.ranhuiMode == 3) {
										game.xlcjApplyJin(player, 4);
										event.finish();
										return;
									}
									if (!result || !result.bool || !result.links || !result.links.length) {
										event.finish();
										return;
									}
									event.chosenCard = { name: result.links[0][2], nature: result.links[0][3] };
									if (event.ranhuiMode == 1) {
										event.chosenCard.isCard = true;
										player.chooseUseTarget(false, event.chosenCard);
									} else if (event.ranhuiMode == 2) {
										player.chooseCard('he', '燃灰：选择手牌或装备区的一张牌当作' + get.translation(event.chosenCard) + '使用').set('ai', function (card) {
											return 6 - get.value(card);
										});
									}
									'step 3'
									if (event.ranhuiMode == 1) {
										if (result && result.bool) {
											game.xlcjConsumeRanhuiUse(player, event.getParent('phaseUse'));
											player.removeMark('xlcj_jin', 2, false);
											game.log(player, '发动【燃灰】，移去 2 个「烬」，视为使用了', event.chosenCard);
										}
										event.finish();
										return;
									}
									if (event.ranhuiMode != 2 || !result || !result.bool || !result.cards || !result.cards.length) {
										event.finish();
										return;
									}
									event.ranhuiRealCards = result.cards.slice(0);
									player.chooseUseTarget(false, event.chosenCard, event.ranhuiRealCards);
									'step 4'
									if (event.ranhuiMode == 2 && result && result.bool) {
										game.xlcjConsumeRanhuiUse(player, event.getParent('phaseUse'));
										player.removeMark('xlcj_jin', 1, false);
										game.log(player, '发动【燃灰】，移去 1 个「烬」，将', event.ranhuiRealCards, '当作', event.chosenCard, '使用');
									}
								},
								ai: {
									order: 6,
									result: {
										player: function (player) {
											var marks = player.countMark('xlcj_jin');
											if (marks >= 2 && player.isDamaged() && player.hasValueTarget({ name: 'tao', isCard: true }, true, true)) return 2;
											if (marks >= 1 && player.countCards('he') > 0 && player.hasValueTarget({ name: 'wuzhong', isCard: true }, true, true)) return 1.5;
											if (player.storage.xlcj_jw_ranhui3_round !== game.roundNumber && (player.hp <= 2 || marks >= 4 || player.maxHp == 1)) return 1.2;
											if (marks >= 2 && player.hasValueTarget({ name: 'sha', isCard: true }, true, true)) return 1;
											if (marks >= 1 && player.countCards('he') > 0) return 0.5;
											return 0;
										},
									},
								},
							},
							// ── 残焰标记壳 ──
							xlcj_can: {
								intro: {
									name: '残',
									content: '拥有 # 个「残」标记；回合开始或结束时可失去 1 点体力并移去 1 个「残」，增加 1 点体力上限。',
								},
							},

							// ── 魏延·烬攫：锁定技，受伤害/失体力/上限变动获「烬」并触发 2/4/7/9 里程碑 ──
							xlcj_wy_jinjue: {
								audio: 'ext:星落成烬:3',
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									game.trySkillAudio('xlcj_wy_jinjue', player, true);
									game.xlcjApplyJin(player, gainNum, 'wy');
								},
							},

							// 魏延 4「烬」mod：杀次数+1且无距离限制（动态挂载，不进 [3]）
							xlcj_wy_mile4_mod: {
								sub: true,
								charlotte: true,
								mod: {
									cardUsable: function (card, player, num) {
										if (typeof num != 'number') return num;
										if ((card.viewAs || card.name) == 'sha') return num + 1;
										return num;
									},
									targetInRange: function (card) {
										if ((card.viewAs || card.name) == 'sha') return true;
									},
								},
							},

							// 魏延 4「烬」吸血：每回合前 X 张造伤【杀】回等量体力（X=已损体力-1，动态挂载）
							xlcj_wy_mile4_heal: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { source: 'damageSource' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || (event.card.viewAs || event.card.name) != 'sha' || (event.num || 0) <= 0) return false;
									var uc = event.getParent('useCard');
									if (!uc || uc.player != player) return false;
									if (uc.xlcj_wy_m4_healed) return true;
									var ph = event.getParent('phase') || 'global';
									var st = player.storage.xlcj_wy_m4_sha;
									var count = (st && st.phase === ph) ? st.cards.length : 0;
									var x = player.getDamagedHp() - 1;
									return count < x;
								},
								content: function () {
									'step 0'
									var uc = trigger.getParent('useCard');
									var ph = trigger.getParent('phase') || 'global';
									if (!player.storage.xlcj_wy_m4_sha || player.storage.xlcj_wy_m4_sha.phase !== ph) {
										player.storage.xlcj_wy_m4_sha = { phase: ph, cards: [] };
									}
									var st = player.storage.xlcj_wy_m4_sha;
									if (uc && !uc.xlcj_wy_m4_healed) {
										var x = player.getDamagedHp() - 1;
										if (st.cards.length >= x) {
											event.finish();
											return;
										}
										uc.xlcj_wy_m4_healed = true;
										st.cards.push(uc);
									}
									game.log(player, '触发【烬攫】（4「烬」），回复', trigger.num, '点体力');
									player.recover(trigger.num);
								},
							},

							// ── 魏延·焚栈：限定技，回合开始时失 1~hp 体力换取本回合狂暴增益 ──
							xlcj_wy_fenzhan: {
								audio: 'ext:星落成烬:3',
								limited: true,
								skillAnimation: true,
								animationColor: 'fire',
								mark: true,
								intro: { content: 'limited' },
								trigger: { player: 'phaseBegin' },
								filter: function (event, player) {
									if (!player.isIn() || player.hp <= 0) return false;
									if ((player.awakenedSkills && player.awakenedSkills.contains('xlcj_wy_fenzhan')) || player.storage.xlcj_wy_fenzhan) return false;
									return true;
								},
								content: function () {
									'step 0'
									var choices = [];
									for (var i = 1; i <= player.hp; i++) {
										choices.push(String(i));
									}
									choices.push('cancel2');
									player.chooseControl(choices).set('prompt', '焚栈（限定技）：选择失去体力点数 X（1 至 ' + player.hp + '）').set('ai', function () {
										var p = _status.event.player;
										var ctrls = _status.event.controls;
										if (p.countCards('h', 'sha') < 1 && p.countMark('xlcj_jin') < 2) return 'cancel2';
										if (p.hp >= 4 && p.maxHp > 2 && p.countCards('h', 'sha') >= 2) return String(p.hp);
										if (p.hp >= 3) return String(Math.min(2, p.hp - 1));
										if (p.hp >= 2) return '1';
										return ctrls.contains('cancel2') ? 'cancel2' : ctrls[0];
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									var x = parseInt(result.control, 10);
									if (!x || x <= 0) {
										event.finish();
										return;
									}
									player.awakenSkill('xlcj_wy_fenzhan');
									player.storage.xlcj_wy_fenzhan = true;
									var ph = trigger.name == 'phase' ? trigger : trigger.getParent('phase');
									player.storage.xlcj_wy_fz_turn = {
										phase: ph,
										x: x,
										shaUsed: 0,
										firstHealUsed: false,
										dmgDone: 0,
									};
									player.addTempSkill('xlcj_wy_fenzhan_mod', { player: 'phaseAfter' });
									player.addTempSkill('xlcj_wy_fenzhan_buff', { player: 'phaseAfter' });
									var avatarKey = (player.name2 == 'xlcj_weiyan') ? 'xlcj_weiyan' : ((player.name == 'xlcj_weiyan') ? 'xlcj_weiyan' : (player.name1 || player.name));
									if (avatarKey && player.setAvatar) {
										player.storage.xlcj_wy_avatar_key = avatarKey;
										player.setAvatar(avatarKey, 'pot_weiyan_achieve');
									}
									if (game.xlcjVfx) {
										game.xlcjVfx.starfall(player, '焚栈破釜', '失 ' + x + ' 血 · 杀次数+' + x + ' · 强中增伤');
										game.xlcjVfx.setAura(player, 'rage');
									}
									game.log(player, '发动限定技', '#g【焚栈】', '，失去', get.cnNumber(x), '点体力');
									player.loseHp(x);
								},
							},

							// 焚栈临时 mod：本回合出杀次数 +X，回合结束还原立绘
							xlcj_wy_fenzhan_mod: {
								sub: true,
								charlotte: true,
								onremove: function (player) {
									delete player.storage.xlcj_wy_fz_turn;
									if (game.xlcjVfx) game.xlcjVfx.setAura(player, 'none');
									var ak = player.storage.xlcj_wy_avatar_key;
									if (ak) {
										delete player.storage.xlcj_wy_avatar_key;
										if ((player.name == ak || player.name2 == ak) && player.setAvatar) {
											player.setAvatar(ak, ak);
										}
									}
								},
								mod: {
									cardUsable: function (card, player, num) {
										if (typeof num != 'number') return num;
										var fz = player.storage.xlcj_wy_fz_turn;
										if (fz && fz.x > 0 && (card.viewAs || card.name) == 'sha') return num + fz.x;
										return num;
									},
								},
							},

							// 焚栈回合内效果：前 X 杀+1伤 / 首杀吸血 / 前 X 次造伤摸或拆
							xlcj_wy_fenzhan_buff: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								direct: true,
								trigger: { player: 'useCard1', source: ['damageBegin1', 'damageSource'] },
								filter: function (event, player, name) {
									var fz = player.storage.xlcj_wy_fz_turn;
									if (!fz || fz.x <= 0) return false;
									if (name == 'useCard1') {
										return Boolean(event.card && (event.card.viewAs || event.card.name) == 'sha' && fz.shaUsed < fz.x);
									}
									if (name == 'damageBegin1') {
										var uc = event.getParent('useCard');
										return Boolean(uc && uc.xlcj_wy_fz_plus1 && event.card == uc.card);
									}
									if (name == 'damageSource') {
										if ((event.num || 0) <= 0) return false;
										var isShaHeal = Boolean(!fz.firstHealUsed && event.card && (event.card.viewAs || event.card.name) == 'sha');
										var isDmgChoice = (fz.dmgDone < fz.x);
										return isShaHeal || isDmgChoice;
									}
									return false;
								},
								content: function () {
									'step 0'
									var fz = player.storage.xlcj_wy_fz_turn;
									var tn = event.triggername || trigger.name;
									if (tn == 'useCard1') {
										fz.shaUsed += 1;
										trigger.xlcj_wy_fz_plus1 = true;
										trigger.directHit.addArray(game.players);
										game.log(trigger.card, '不可被响应');
										event.finish();
										return;
									}
									if (tn == 'damageBegin1') {
										trigger.num += 1;
										event.finish();
										return;
									}
									if (!fz || (trigger.num || 0) <= 0) {
										event.finish();
										return;
									}
									if (!fz.firstHealUsed && trigger.card && (trigger.card.viewAs || trigger.card.name) == 'sha') {
										fz.firstHealUsed = true;
										game.log(player, '【焚栈】首【杀】吸血，回复', trigger.num, '点体力');
										player.recover(trigger.num);
									}
									if (fz.dmgDone >= fz.x) {
										event.finish();
										return;
									}
									fz.dmgDone += 1;
									var t = trigger.player;
									var num = trigger.num;
									event.fzTarget = t;
									event.fzNum = num;
									var opts = ['摸 ' + num + ' 张牌'];
									if (t && t.isIn() && t.countCards('he') > 0) {
										opts.push('弃置目标至多 ' + num + ' 张牌');
									}
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '焚栈（第 ' + fz.dmgDone + '/' + fz.x + ' 次造伤）：选择一项执行').set('ai', function () {
										var p = _status.event.player;
										var ctrls = _status.event.controls;
										if (p.countCards('h') <= 2) return ctrls[0];
										for (var i = 0; i < ctrls.length; i++) {
											if (ctrls[i].indexOf('弃置') === 0) return ctrls[i];
										}
										return ctrls[0];
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									if (result.control.indexOf('摸') === 0) {
										player.draw(event.fzNum);
									} else {
										var t = event.fzTarget;
										var cnt = (t && t.isIn()) ? Math.min(event.fzNum, t.countCards('he')) : 0;
										if (cnt > 0) {
											player.discardPlayerCard(t, 'he', cnt, true);
										}
									}
								},
							},

							// ── 魏延·镇远：每名角色每回合限一次，移 1「烬」令指定自己的牌整体无效并在结算后获得之 ──
							xlcj_wy_zhenyuan: {
								audio: 'ext:星落成烬:3',
								forced: false,
								group: ['xlcj_wy_zhenyuan_collect'],
								trigger: { target: 'useCardToTargeted' },
								prompt2: function (event) {
									return '移去 1 个「烬」标记，令 ' + get.translation(event.card) + ' 无效，结算结束后若仍在弃牌堆则获得之';
								},
								filter: function (event, player) {
									if (!player.isIn() || player.countMark('xlcj_jin') < 1) return false;
									if (!event.player || event.player == player) return false;
									var uc = event.getParent();
									if (!uc || uc.all_excluded) return false;
									var ph = event.getParent('phase') || 'global';
									var st = player.storage.xlcj_wy_zy_log;
									if (st && st.phase === ph && st.users.contains(event.player)) return false;
									return true;
								},
								check: function (event, player) {
									var uc = event.getParent();
									if (!uc || !uc.targets || !uc.targets.length) return false;
									var eff = 0;
									for (var i = 0; i < uc.targets.length; i++) {
										eff += get.effect(uc.targets[i], event.card, event.player, player);
									}
									return eff < 0;
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase') || 'global';
									if (!player.storage.xlcj_wy_zy_log || player.storage.xlcj_wy_zy_log.phase !== ph) {
										player.storage.xlcj_wy_zy_log = { phase: ph, users: [] };
									}
									player.storage.xlcj_wy_zy_log.users.add(trigger.player);
									player.removeMark('xlcj_jin', 1, false);
									var uc = trigger.getParent();
									if (uc) {
										if (uc.targets) uc.targets.length = 0;
										uc.all_excluded = true;
										uc.xlcj_wy_zy_collect = uc.xlcj_wy_zy_collect || [];
										uc.xlcj_wy_zy_collect.add(player);
									}
									if (game.xlcjVfx) game.xlcjVfx.seal(player, '镇', 'gold');
									game.log(player, '发动【镇远】，移去 1 个「烬」，令', trigger.card, '无效');
								},
							},

							// 镇远·收：无效牌结算结束后若仍在弃牌堆，则获得之
							xlcj_wy_zhenyuan_collect: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								direct: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									return Boolean(player.isIn() && event.xlcj_wy_zy_collect && event.xlcj_wy_zy_collect.contains(player) && event.cards && event.cards.length);
								},
								content: function () {
									'step 0'
									var gainCards = [];
									for (var i = 0; i < trigger.cards.length; i++) {
										var c = trigger.cards[i];
										var pos = c ? get.position(c, true) : null;
										if (pos == 'o' || pos == 'd') gainCards.push(c);
									}
									if (gainCards.length) {
										player.gain(gainCards, 'gain2');
										game.log(player, '【镇远】结算后获得了', gainCards);
									}
								},
							},

							// ── 魏延·残焰：上限 > 2 时濒死失 2 上限调至 1 血获「残」；回合首末失 1 血赎回 1 上限 ──
							xlcj_wy_canyan: {
								audio: 'ext:星落成烬:3',
								forced: false,
								group: ['xlcj_wy_canyan_redeem'],
								trigger: { player: 'dying' },
								filter: function (event, player) {
									return player.hp <= 0 && player.maxHp > 2;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									player.loseMaxHp(2);
									'step 1'
									if (player.isIn() && player.hp < 1) {
										player.recover(1 - player.hp);
									}
									'step 2'
									if (player.isIn()) {
										if (!player.hasSkill('xlcj_can')) player.addSkill('xlcj_can');
										player.addMark('xlcj_can', 1);
									}
								},
								ai: {
									save: true,
									result: {
										player: 5,
									},
								},
							},

							// 残焰·赎回：回合开始或结束时可失去 1 点体力，增加 1 点上限并移去 1 个「残」
							xlcj_wy_canyan_redeem: {
								sub: true,
								audio: 'xlcj_wy_canyan',
								forced: false,
								trigger: { player: ['phaseBegin', 'phaseEnd'] },
								filter: function (event, player) {
									return player.isIn() && player.hasMark('xlcj_can');
								},
								check: function (event, player) {
									return player.hp > 1;
								},
								prompt2: '失去 1 点体力，增加 1 点体力上限并移去 1 个「残」标记',
								content: function () {
									'step 0'
									player.loseHp(1);
									'step 1'
									if (player.isIn()) {
										player.gainMaxHp(1);
										player.removeMark('xlcj_can', 1);
										if (player.countMark('xlcj_can') <= 0) {
											player.unmarkSkill('xlcj_can');
											player.removeSkill('xlcj_can');
										}
									}
								},
							},

							// ── 魏延·烈斩：每回合限两次，失 1 体力视为无距离使用或打出任意属性【杀】 ──
							xlcj_wy_liezhan: {
								audio: 'ext:星落成烬:3',
								enable: ['chooseToUse', 'chooseToRespond'],
								usable: 2,
								filter: function (event, player) {
									if (!player.isIn() || player.hp <= 0) return false;
									return game.xlcjGetLiezhanCards(player, event).length > 0;
								},
								chooseButton: {
									dialog: function (event, player) {
										var list = game.xlcjGetLiezhanCards(player, event);
										return ui.create.dialog('烈斩：选择要视为使用或打出的【杀】', [list, 'vcard']);
									},
									check: function (button) {
										var parent = _status.event.getParent();
										var player = _status.event.player;
										if (!parent || parent.type != 'phase') {
											return button.link[3] == 'fire' ? 1.2 : (button.link[3] ? 1.1 : 1);
										}
										var card = { name: 'sha', isCard: true, storage: { xlcj_wy_liezhan: true } };
										if (button.link[3]) card.nature = button.link[3];
										var val = player.getUseValue(card);
										if (val <= 0) return 0;
										if (player.hp <= 2 && !player.storage.xlcj_wy_fz_turn) {
											var finishOff = game.hasPlayer(function (cur) {
												return get.attitude(player, cur) < 0 && cur.hp <= 1 && get.effect(cur, card, player, player) > 0;
											});
											if (!finishOff) return 0;
										}
										return val;
									},
									backup: function (links) {
										var viewAsCard = {
											name: links[0][2],
											isCard: true,
											storage: { xlcj_wy_liezhan: true },
										};
										if (links[0][3]) viewAsCard.nature = links[0][3];
										return {
											audio: 'xlcj_wy_liezhan',
											filterCard: function () { return false; },
											selectCard: -1,
											popname: true,
											viewAs: viewAsCard,
											onuse: function (result, player) {
												player.loseHp(1);
											},
											onrespond: function (event, player) {
												player.loseHp(1);
											},
										};
									},
									prompt: function (links) {
										var nat = links[0][3] ? get.translation(links[0][3]) : '';
										return '失去 1 点体力，视为无距离限制使用或打出【' + nat + get.translation(links[0][2]) + '】';
									},
								},
								mod: {
									targetInRange: function (card) {
										if (card && card.storage && card.storage.xlcj_wy_liezhan) return true;
									},
								},
								ai: {
									respondSha: true,
									skillTagFilter: function (player) {
										if (!player.isIn() || player.hp <= 0) return false;
										if (get.skillCount('xlcj_wy_liezhan', player) >= 2) return false;
									},
									order: function (item, player) {
										if (!player || player.hp <= 1) return 0;
										return get.order({ name: 'sha' }) - 0.4;
									},
								},
							},

							// 烈斩转化备份壳（提供译名与日志动画挂载）
							xlcj_wy_liezhan_backup: {
								sub: true,
								charlotte: true,
							},

							// =================================================================
							// 烬·诸葛亮（xlcj_zhugeliang）全套技能（全部 forever: true 免疫封印）
							// =================================================================

							// ── 诸葛亮·烬攫：锁定技，受伤害/失体力/上限变化得「烬」并触发 2/4/6/7/9 档 ──
							xlcj_zgl_jinjue: {
								audio: 'ext:星落成烬:3',
								forever: true,
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									var voicePool = ['dcjincui', 'jsrgwentian', 'dcqingshi'];
									var pickVoice = voicePool[Math.floor(Math.random() * voicePool.length)];
									game.trySkillAudio(pickVoice, player, true);
									game.xlcjApplyJin(player, gainNum, 'zgl');
								},
							},

							// 4 烬衍生 mod（动态挂载，不进武将 [3]）
							xlcj_zgl_mile4_mod: {
								sub: true,
								charlotte: true,
								forever: true,
								mod: {
									maxHandcard: function (player, num) {
										return num + 2;
									},
									targetInRange: function (card) {
										if (!card) return;
										var tp = get.type(card);
										if (tp == 'trick' || tp == 'delay') return true;
									},
								},
							},

							// 4 烬衍生：使用锦囊牌后摸一张牌（每回合限两次）
							xlcj_zgl_mile4_draw: {
								audio: 'dcqingshi',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								usable: 2,
								trigger: { player: 'useCardAfter' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									var tp = get.type(event.card);
									return tp == 'trick' || tp == 'delay';
								},
								content: function () {
									'step 0'
									player.draw(1);
								},
							},

							// 6 烬衍生：杀和普通伤害锦囊不可响应 + 每回合首次造成伤害后令他人横置或弃置一张牌
							xlcj_zgl_mile6_buff: {
								audio: 'jsrgchushi',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { player: 'useCard', source: 'damageSource' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									if (event.name == 'useCard') {
										if (!event.card) return false;
										var cn = event.card.viewAs || event.card.name;
										if (cn == 'sha') return true;
										return get.type(event.card) == 'trick' && get.tag(event.card, 'damage');
									}
									if (event.num <= 0) return false;
									var ph = event.getParent('phase');
									if (player.storage.xlcj_zgl_m6_phase === ph) return false;
									return game.hasPlayer(function (current) {
										return current != player && current.isIn() && (!current.isLinked() || current.countCards('he') > 0);
									});
								},
								content: function () {
									'step 0'
									if (trigger.name == 'useCard') {
										trigger.directHit.addArray(game.players);
										event.finish();
										return;
									}
									player.storage.xlcj_zgl_m6_phase = trigger.getParent('phase');
									player.chooseTarget('烬攫（6「烬」）：选择一名其他角色，令其横置或弃置一张牌', function (card, pl, target) {
										return target != pl && target.isIn() && (!target.isLinked() || target.countCards('he') > 0);
									}).set('ai', function (target) {
										return -get.attitude(_status.event.player, target);
									});
									'step 1'
									if (!result || !result.bool || !result.targets || !result.targets.length) {
										event.finish();
										return;
									}
									event.m6Target = result.targets[0];
									player.line(event.m6Target, 'thunder');
									var canLink = !event.m6Target.isLinked();
									var canDrop = event.m6Target.countCards('he') > 0;
									if (canLink && canDrop) {
										event.m6Auto = null;
										player.chooseControl('令其横置', '令其弃置一张牌').set('prompt', '选择对 ' + get.translation(event.m6Target) + ' 执行的效果').set('ai', function () {
											var t = _status.event.getParent().m6Target;
											return (t && t.countCards('he') >= 2) ? '令其弃置一张牌' : '令其横置';
										});
									} else {
										event.m6Auto = canLink ? 'link' : 'drop';
									}
									'step 2'
									if (!event.m6Target || !event.m6Target.isIn()) {
										event.finish();
										return;
									}
									if (event.m6Auto == 'link' || (!event.m6Auto && result && result.control == '令其横置')) {
										if (!event.m6Target.isLinked()) event.m6Target.link(true);
									} else if (event.m6Target.countCards('he') > 0) {
										event.m6Target.chooseToDiscard('he', 1, true);
									}
								},
							},

							// 7 烬衍生：额外回合开始时回 1 血摸 1 牌（触发一次后自移除）
							xlcj_zgl_mile7_bonus: {
								audio: 'jsrgwentian',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { player: 'phaseBegin' },
								filter: function (event, player) {
									return player.isIn() && !!player.storage.xlcj_zgl_extra_bonus;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_zgl_extra_bonus = false;
									player.removeSkill('xlcj_zgl_mile7_bonus');
									if (player.isDamaged()) player.recover(1);
									'step 1'
									player.draw(1);
								},
							},

							// 9 烬衍生：此后每轮开始时回复 1 点体力（用 phaseBefore + 轮号闸门替代 roundStart）
							xlcj_zgl_mile9_round: {
								audio: 'dczhizhe',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								direct: true,
								trigger: { global: 'phaseBefore' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									var rn = Math.max(1, game.roundNumber || 0);
									return player.storage.xlcj_zgl_m9_round !== rn;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_zgl_m9_round = Math.max(1, game.roundNumber || 0);
									if (player.isDamaged()) {
										game.trySkillAudio('xlcj_zgl_mile9_round', player, true);
										player.recover(1);
									}
								},
							},

							// ── 诸葛亮·禳星：主动卖血/熄灯摸2+重置形态专属技次数 + 回合结束自动缓降至 4 上限观星或回血 ──
							xlcj_zgl_rangxing: {
								audio: 'ext:星落成烬:3',
								forever: true,
								enable: 'phaseUse',
								group: ['xlcj_zgl_rangxing_end'],
								filter: function (event, player) {
									if (!player.isIn()) return false;
									if (player.hp <= 0 && player.maxHp <= 4) return false;
									var phaseUse = event.name == 'phaseUse' ? event : event.getParent('phaseUse');
									if (!phaseUse) return false;
									var st = player.storage.xlcj_zgl_rangxing_stat;
									if (st && st.phase === phaseUse && st.count >= 1) return false;
									return true;
								},
								content: function () {
									'step 0'
									event.rxPhaseUse = event.getParent('phaseUse');
									if (player.maxHp > 4) {
										event.rxAskedCost = true;
										var opts = [];
										if (player.hp > 0) opts.push('失去1点体力');
										opts.push('失去1点体力上限');
										opts.push('cancel2');
										player.chooseControl(opts).set('prompt', '禳星：选择发动代价（摸两张牌并重置当前形态专属技次数）').set('ai', function () {
											var p = _status.event.player;
											if (p.maxHp > 4) return '失去1点体力上限';
											return '失去1点体力';
										});
									} else {
										event.rxAskedCost = false;
									}
									'step 1'
									var mode = 'hp';
									if (event.rxAskedCost) {
										if (!result || !result.control || result.control == 'cancel2') {
											event.finish();
											return;
										}
										if (result.control == '失去1点体力上限') mode = 'maxHp';
									}
									if (!player.storage.xlcj_zgl_rangxing_stat || player.storage.xlcj_zgl_rangxing_stat.phase !== event.rxPhaseUse) {
										player.storage.xlcj_zgl_rangxing_stat = { phase: event.rxPhaseUse, count: 0 };
									}
									player.storage.xlcj_zgl_rangxing_stat.count += 1;
									if (mode == 'maxHp') {
										if (game.xlcjVfx) game.xlcjVfx.extinguishStar(player, player.maxHp - 1);
										player.loseMaxHp(1);
									} else {
										player.loseHp(1);
									}
									'step 2'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									player.draw(2);
									if (player.storage.xlcj_zgl_tianlei_stat) {
										player.storage.xlcj_zgl_tianlei_stat.count = 0;
									}
									if (player.storage.xlcj_zgl_qimen_stat) {
										player.storage.xlcj_zgl_qimen_stat.count = 0;
									}
									game.log(player, '发动【禳星】，重置了形态专属技能的已用次数');
								},
								ai: {
									order: 7,
									result: {
										player: function (player) {
											if (player.maxHp > 4 && player.hp >= 2) return 2;
											if (player.hp >= 3) return 1.5;
											return 0;
										},
									},
								},
							},

							xlcj_zgl_rangxing_end: {
								audio: 'xlcj_zgl_rangxing',
								sub: true,
								charlotte: true,
								forever: true,
								locked: true,
								forced: true,
								trigger: { player: 'phaseJieshuBegin' },
								filter: function (event, player) {
									return player.isIn();
								},
								content: function () {
									'step 0'
									event.rxGained = false;
									if (player.maxHp > 4) {
										event.rxHigh = true;
										if (game.xlcjVfx) game.xlcjVfx.extinguishStar(player, player.maxHp - 1);
										player.loseMaxHp(1);
									} else {
										event.rxHigh = false;
									}
									'step 1'
									var cnt = event.rxHigh ? Math.max(1, player.maxHp) : 3;
									event.rxCards = get.cards(cnt);
									if (!event.rxCards || !event.rxCards.length) {
										if (player.isDamaged()) player.recover(1);
										event.finish();
										return;
									}
									if (event.rxHigh) {
										player.chooseButton(['禳星：将其中任意张牌置入弃牌堆', [event.rxCards, 'card']], [0, event.rxCards.length]).set('ai', function (button) {
											return 5 - get.value(button.link);
										});
									}
									'step 2'
									if (event.rxHigh && result && result.bool && result.links && result.links.length) {
										var toDrop = result.links.slice(0);
										for (var i = 0; i < toDrop.length; i++) {
											event.rxCards.remove(toDrop[i]);
										}
										game.cardsDiscard(toDrop);
									}
									event.rxAskedGain = false;
									if (event.rxCards.length) {
										event.rxAskedGain = true;
										player.chooseButton(['禳星：可获得其中至多 1 张牌（不获得则回复 1 点体力）', [event.rxCards, 'card']], [0, 1]).set('ai', function (button) {
											var p = _status.event.player;
											if (p.isDamaged() && p.hp <= 2 && get.value(button.link) < 7) return 0;
											return get.value(button.link);
										});
									}
									'step 3'
									if (event.rxAskedGain && result && result.bool && result.links && result.links.length) {
										event.rxGained = true;
										var toGain = result.links.slice(0);
										for (var j = 0; j < toGain.length; j++) {
											event.rxCards.remove(toGain[j]);
										}
										player.gain(toGain, 'gain2');
									}
									if (!event.rxGained && player.isDamaged()) {
										player.recover(1);
									}
									'step 4'
									if (!event.rxCards.length) {
										event.finish();
										return;
									}
									player.chooseToMove('禳星：将剩余牌置于牌堆顶或牌堆底', true).set('list', [
										['牌堆顶', event.rxCards],
										['牌堆底', []],
									]).set('ai', function (list) {
										return list;
									});
									'step 5'
									var topList = (result && result.moved && result.moved[0]) ? result.moved[0] : event.rxCards;
									var botList = (result && result.moved && result.moved[1]) ? result.moved[1] : [];
									for (var t = topList.length - 1; t >= 0; t--) {
										ui.cardPile.insertBefore(topList[t], ui.cardPile.firstChild);
									}
									for (var b = 0; b < botList.length; b++) {
										ui.cardPile.appendChild(botList[b]);
									}
									game.updateRoundNumber();
								},
							},

							// ── 诸葛亮·经天：开局及每轮切换【北伐】/【八阵】，9 烬永久双开 ──
							xlcj_zgl_jingtian: {
								audio: 'dcqingshi',
								forever: true,
								forced: true,
								mark: true,
								intro: {
									name: '经天',
									content: function (storage, player) {
										var st = player && player.storage ? player.storage.xlcj_zgl_stance : null;
										if (st == 'both') return '当前形态：【北伐】+【八阵】（双形态同开）';
										if (st == 'def') return '当前形态：【八阵】（守势）';
										if (st == 'atk') return '当前形态：【北伐】（攻势）';
										return '尚未选择形态';
									},
								},
								onremove: function (player) {
									var allSub = [
										'xlcj_zgl_beifa_mod', 'xlcj_zgl_beifa_buff', 'xlcj_zgl_tianlei',
										'xlcj_zgl_bazhen_equip', 'xlcj_zgl_kongcheng', 'xlcj_zgl_qimen',
									];
									for (var i = 0; i < allSub.length; i++) player.removeSkill(allSub[i]);
									player.unmarkSkill('xlcj_zgl_jingtian');
									delete player.storage.xlcj_zgl_stance;
									if (game.xlcjVfx) game.xlcjVfx.setAura(player, 'none');
								},
								trigger: { global: ['gameStart', 'gameDrawAfter', 'phaseBefore'], player: 'enterGame' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									if ((player.storage.xlcj_jin_total || 0) >= 9) return false;
									var rn = Math.max(1, game.roundNumber || 0);
									if (player.storage.xlcj_zgl_stance_round === rn && player.storage.xlcj_zgl_stance) return false;
									return true;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_zgl_stance_round = Math.max(1, game.roundNumber || 0);
									player.chooseControl('北伐（攻势）', '八阵（守势）').set('prompt', '经天：选择本轮切换的形态').set('ai', function () {
										var p = _status.event.player;
										return (p.hp <= 2 && p.countCards('h') <= 2) ? '八阵（守势）' : '北伐（攻势）';
									});
									'step 1'
									var mode = (result && result.control == '八阵（守势）') ? 'def' : 'atk';
									game.xlcjSwitchZglStance(player, mode);
									game.log(player, '切换形态为', mode == 'def' ? '#b【八阵】' : '#r【北伐】');
								},
							},

							// 北伐 mod：出牌阶段杀次数上限 +1，【天雷】转化牌无次数限制
							xlcj_zgl_beifa_mod: {
								sub: true,
								charlotte: true,
								forever: true,
								mod: {
									cardUsable: function (card, player, num) {
										if (card && card.storage && card.storage.xlcj_zgl_tianlei_free) return Infinity;
										if (typeof num != 'number') return num;
										if ((card.viewAs || card.name) == 'sha') return num + 1;
										return num;
									},
								},
							},

							// 北伐增益：每回合首次用杀/普通锦囊额外指定1合法目标；每回合首张杀/普通伤害锦囊伤害 +1
							xlcj_zgl_beifa_buff: {
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCard2', source: 'damageBegin1' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									var ph = event.getParent('phase');
									if (event.name == 'damage') {
										if (!event.card) return false;
										if (player.storage.xlcj_zgl_bf_dmg_phase === ph) return false;
										var cn = event.card.viewAs || event.card.name;
										if (cn == 'sha') return true;
										return get.type(event.card) == 'trick' && get.tag(event.card, 'damage');
									}
									if (!event.card || !event.targets) return false;
									if (player.storage.xlcj_zgl_bf_target_phase === ph) return false;
									var cName = event.card.viewAs || event.card.name;
									var isOk = (cName == 'sha') || (get.type(event.card) == 'trick');
									if (!isOk) return false;
									return game.hasPlayer(function (current) {
										return !event.targets.contains(current)
											&& lib.filter.targetEnabled2(event.card, player, current)
											&& lib.filter.targetInRange(event.card, player, current);
									});
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase');
									if (trigger.name == 'damage') {
										player.storage.xlcj_zgl_bf_dmg_phase = ph;
										trigger.num += 1;
										event.finish();
										return;
									}
									event.bfPhase = ph;
									player.chooseTarget('北伐：可为此【' + get.translation(trigger.card) + '】额外指定一个目标（每回合限一次）', function (card, pl, target) {
										var tEvt = _status.event.getTrigger();
										return tEvt
											&& !tEvt.targets.contains(target)
											&& lib.filter.targetEnabled2(tEvt.card, pl, target)
											&& lib.filter.targetInRange(tEvt.card, pl, target);
									}).set('ai', function (target) {
										var tEvt = _status.event.getTrigger();
										if (!tEvt) return 0;
										return get.effect(target, tEvt.card, _status.event.player, _status.event.player);
									});
									'step 1'
									if (result && result.bool && result.targets && result.targets.length) {
										player.storage.xlcj_zgl_bf_target_phase = event.bfPhase;
										var extraT = result.targets[0];
										trigger.targets.add(extraT);
										player.line(extraT, 'fire');
										game.log(player, '发动【北伐】，为', trigger.card, '额外指定目标', extraT);
									}
								},
							},

							// 北伐专属技【天雷】：出牌阶段限两次，弃1牌/失1血/耗1烬直伤，或耗1烬手牌当普通锦囊/属性杀
							xlcj_zgl_tianlei: {
								audio: 'ext:星落成烬:3',
								sub: true,
								forever: true,
								enable: 'phaseUse',
								filter: function (event, player) {
									if (!player.isIn()) return false;
									var phaseUse = event.name == 'phaseUse' ? event : event.getParent('phaseUse');
									if (!phaseUse) return false;
									var st = player.storage.xlcj_zgl_tianlei_stat;
									var used = (st && st.phase === phaseUse) ? st.count : 0;
									if (used >= 2) return false;
									var hasOther = game.hasPlayer(function (c) { return c != player && c.isIn(); });
									var can1 = hasOther && (player.countCards('he') > 0 || player.hp > 0 || player.countMark('xlcj_jin') > 0);
									var can2 = player.countMark('xlcj_jin') > 0 && player.countCards('h') > 0 && game.xlcjGetZglTianleiCards(player).length > 0;
									return can1 || can2;
								},
								content: function () {
									'step 0'
									var phaseUse = event.getParent('phaseUse');
									if (!player.storage.xlcj_zgl_tianlei_stat || player.storage.xlcj_zgl_tianlei_stat.phase !== phaseUse) {
										player.storage.xlcj_zgl_tianlei_stat = { phase: phaseUse, count: 0 };
									}
									var used = player.storage.xlcj_zgl_tianlei_stat.count;
									var hasOther = game.hasPlayer(function (c) { return c != player && c.isIn(); });
									var can1 = hasOther && (player.countCards('he') > 0 || player.hp > 0 || player.countMark('xlcj_jin') > 0);
									var can2 = player.countMark('xlcj_jin') > 0 && player.countCards('h') > 0 && game.xlcjGetZglTianleiCards(player).length > 0;
									var opts = [];
									if (can1) opts.push('燃烬直伤（弃1牌/失1血/耗1烬）');
									if (can2) opts.push('化阵奇谋（耗1烬手牌当锦囊/属性杀）');
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '天雷：选择一项执行（本阶段剩余 ' + Math.max(0, 2 - used) + ' 次）').set('ai', function () {
										var ctrls = _status.event.controls;
										if (ctrls.contains('燃烬直伤（弃1牌/失1血/耗1烬）')) return '燃烬直伤（弃1牌/失1血/耗1烬）';
										if (ctrls.contains('化阵奇谋（耗1烬手牌当锦囊/属性杀）')) return '化阵奇谋（耗1烬手牌当锦囊/属性杀）';
										return 'cancel2';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									if (result.control == '燃烬直伤（弃1牌/失1血/耗1烬）') {
										event.tlMode = 1;
										var costOpts = [];
										if (player.countCards('he') > 0) costOpts.push('弃置一张牌');
										if (player.hp > 0) costOpts.push('失去1点体力');
										if (player.countMark('xlcj_jin') > 0) costOpts.push('消耗1个「烬」');
										costOpts.push('cancel2');
										player.chooseControl(costOpts).set('prompt', '天雷：选择发动代价').set('ai', function () {
											var p = _status.event.player;
											var cs = _status.event.controls;
											if (cs.contains('弃置一张牌') && p.countCards('he') >= 3) return '弃置一张牌';
											if (cs.contains('失去1点体力') && p.hp >= 3 && (p.storage.xlcj_jin_total || 0) < 9) return '失去1点体力';
											if (cs.contains('消耗1个「烬」')) return '消耗1个「烬」';
											return cs[0];
										});
									} else {
										event.tlMode = 2;
										var vlist = game.xlcjGetZglTianleiCards(player);
										if (!vlist.length) {
											event.finish();
											return;
										}
										player.chooseButton(['天雷：选择要转化的普通锦囊牌或属性【杀】（消耗1「烬」）', [vlist, 'vcard']], false).set('ai', function (button) {
											return _status.event.player.getUseValue({ name: button.link[2], nature: button.link[3], isCard: true }, true, false);
										});
									}
									'step 2'
									if (event.tlMode == 1) {
										if (!result || !result.control || result.control == 'cancel2') {
											event.finish();
											return;
										}
										event.tlCost = result.control;
										if (event.tlCost == '弃置一张牌') {
											player.chooseCard('he', 1, false, '天雷：选择弃置一张牌');
										}
									} else {
										if (!result || !result.bool || !result.links || !result.links.length) {
											event.finish();
											return;
										}
										event.tlVcard = { name: result.links[0][2], isCard: true, storage: { xlcj_zgl_tianlei_free: true } };
										if (result.links[0][3]) event.tlVcard.nature = result.links[0][3];
										player.chooseCard('h', 1, false, '天雷：选择一张手牌当作【' + get.translation(event.tlVcard) + '】使用');
									}
									'step 3'
									if (event.tlMode == 1) {
										if (event.tlCost == '弃置一张牌') {
											if (!result || !result.bool || !result.cards || !result.cards.length) {
												event.finish();
												return;
											}
											player.discard(result.cards);
										} else if (event.tlCost == '失去1点体力') {
											player.loseHp(1);
										} else {
											player.removeMark('xlcj_jin', 1, false);
										}
										player.storage.xlcj_zgl_tianlei_stat.count += 1;
									} else {
										if (!result || !result.bool || !result.cards || !result.cards.length) {
											event.finish();
											return;
										}
										event.tlRealCards = result.cards.slice(0);
										player.chooseUseTarget(event.tlVcard, event.tlRealCards, false, false);
									}
									'step 4'
									if (event.tlMode == 1) {
										if (!player.isIn()) {
											event.finish();
											return;
										}
										player.chooseTarget('天雷：选择一名其他角色造成 1 点属性伤害', true, function (card, pl, target) {
											return target != pl && target.isIn();
										}).set('ai', function (target) {
											return -get.attitude(_status.event.player, target) + (target.isLinked() ? 2 : 0);
										});
									} else {
										if (result && result.bool) {
											player.removeMark('xlcj_jin', 1, false);
											player.storage.xlcj_zgl_tianlei_stat.count += 1;
										}
										event.finish();
										return;
									}
									'step 5'
									if (!result || !result.bool || !result.targets || !result.targets.length) {
										event.finish();
										return;
									}
									event.tlTarget = result.targets[0];
									player.chooseControl('火焰伤害', '雷电伤害').set('prompt', '天雷：选择伤害属性').set('ai', function () {
										return '雷电伤害';
									});
									'step 6'
									var nat = (result && result.control == '火焰伤害') ? 'fire' : 'thunder';
									var t = event.tlTarget;
									if (!t || !t.isIn()) {
										event.finish();
										return;
									}
									event.tlWasLinked = t.isLinked();
									player.line(t, nat);
									if (game.xlcjVfx) game.xlcjVfx.strike(player, t, nat);
									t.damage(1, nat, player);
									'step 7'
									if (event.tlWasLinked) {
										if (player.isIn()) player.draw(1);
									} else if (event.tlTarget && event.tlTarget.isIn() && !event.tlTarget.isLinked()) {
										event.tlTarget.link(true);
									}
								},
								ai: {
									order: 8,
									result: {
										player: 1,
									},
								},
							},

							// 八阵形态：无防具视同八卦阵 + 判定前耗 1 烬改红桃
							xlcj_zgl_bazhen_equip: {
								audio: 'sbguanxing',
								sub: true,
								forever: true,
								locked: true,
								group: ['xlcj_zgl_bazhen_judge'],
								trigger: { player: ['chooseToRespondBegin', 'chooseToUseBegin'] },
								filter: function (event, player) {
									if (!player.isIn() || player.getEquip(2)) return false;
									if (event.responded) return false;
									if (!event.filterCard || !event.filterCard({ name: 'shan' }, player, event)) return false;
									if (event.name == 'chooseToRespond' && !lib.filter.cardRespondable({ name: 'shan' }, player, event)) return false;
									return true;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									player.judge('bagua', function (card) {
										return get.color(card) == 'red' ? 1.5 : -0.5;
									});
									'step 1'
									if (result && result.judge > 0) {
										trigger.untrigger();
										trigger.set('responded', true);
										trigger.result = { bool: true, card: { name: 'shan', isCard: true } };
									}
								},
							},

							xlcj_zgl_bazhen_judge: {
								audio: 'jsrgwentian',
								sub: true,
								charlotte: true,
								forever: true,
								trigger: { player: 'judge' },
								filter: function (event, player) {
									if (!player.isIn() || player.countMark('xlcj_jin') < 1 || event.player != player) return false;
									var c = event.player && event.player.judging ? event.player.judging[0] : null;
									return Boolean(c && get.suit(c) != 'heart');
								},
								check: function (event, player) {
									var c = event.player && event.player.judging ? event.player.judging[0] : null;
									if (!c) return false;
									if (event.judge && event.judge(c) < 0) return true;
									return get.suit(c) != 'heart' && player.countMark('xlcj_jin') >= 3;
								},
								content: function () {
									'step 0'
									player.removeMark('xlcj_jin', 1, false);
									if (!trigger.fixedResult) trigger.fixedResult = {};
									trigger.fixedResult.suit = 'heart';
									trigger.fixedResult.color = 'red';
									game.log(player, '消耗 1 个「烬」，令本次判定结果视为', '#r红桃');
								},
							},

							// 八阵形态：真·空城 + 回合结束扣手牌置「阵」+ 回合开始强制收回（至少2张回1血）
							xlcj_zgl_kongcheng: {
								audio: 'sbkongcheng',
								sub: true,
								forever: true,
								locked: true,
								group: ['xlcj_zgl_kongcheng_store', 'xlcj_zgl_kongcheng_return'],
								onremove: function (player) {
									var zcards = player.getExpansions('xlcj_zgl_zhen');
									if (zcards && zcards.length) {
										var zCount = zcards.length;
										player.gain(zcards, 'gain2');
										if (zCount >= 2 && player.isIn() && player.isDamaged()) {
											player.recover(1);
										}
									}
								},
								mod: {
									targetEnabled: function (card, player, target) {
										if (target.countCards('h') == 0 && player != target) return false;
									},
								},
							},

							xlcj_zgl_kongcheng_store: {
								audio: 'sbkongcheng',
								sub: true,
								charlotte: true,
								forever: true,
								forced: false,
								trigger: { player: 'phaseJieshuBegin' },
								filter: function (event, player) {
									return player.isIn() && player.countCards('h') > 0;
								},
								check: function (event, player) {
									return player.countCards('h') <= 4;
								},
								content: function () {
									'step 0'
									player.chooseCard('h', [1, player.countCards('h')], '空城：可将任意张手牌扣置于武将牌上称为「阵」（下回合开始收回，至少 2 张时回复 1 点体力）');
									'step 1'
									if (result && result.bool && result.cards && result.cards.length) {
										var next = player.addToExpansion(result.cards, player, 'giveAuto');
										next.gaintag.add('xlcj_zgl_zhen');
										player.markSkill('xlcj_zgl_zhen');
									}
								},
							},

							xlcj_zgl_kongcheng_return: {
								audio: 'sbkongcheng',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { player: 'phaseBegin' },
								filter: function (event, player) {
									return player.isIn() && player.getExpansions('xlcj_zgl_zhen').length > 0;
								},
								content: function () {
									'step 0'
									var zcards = player.getExpansions('xlcj_zgl_zhen');
									event.zCount = zcards ? zcards.length : 0;
									if (event.zCount > 0) player.gain(zcards, 'gain2');
									'step 1'
									if (event.zCount >= 2 && player.isIn() && player.isDamaged()) {
										player.recover(1);
									}
								},
							},

							// 「阵」标记壳
							xlcj_zgl_zhen: {
								intro: {
									name: '阵',
									content: 'expansion',
									markcount: 'expansion',
								},
							},

							// 八阵专属技【奇门】：出牌阶段耗1烬单目标横置+封非锁定技+多手牌弃1；被动每名他角色回合限一次无效并摸1或回1
							xlcj_zgl_qimen: {
								audio: 'jsrgchushi',
								sub: true,
								forever: true,
								enable: 'phaseUse',
								group: ['xlcj_zgl_qimen_def'],
								filter: function (event, player) {
									if (!player.isIn() || player.countMark('xlcj_jin') < 1) return false;
									var phaseUse = event.name == 'phaseUse' ? event : event.getParent('phaseUse');
									if (!phaseUse) return false;
									var st = player.storage.xlcj_zgl_qimen_stat;
									if (st && st.phase === phaseUse && st.count >= 1) return false;
									return game.hasPlayer(function (c) { return c != player && c.isIn(); });
								},
								selectTarget: 1,
								filterTarget: function (card, player, target) {
									return target != player && target.isIn();
								},
								content: function () {
									'step 0'
									var phaseUse = event.getParent('phaseUse');
									if (!player.storage.xlcj_zgl_qimen_stat || player.storage.xlcj_zgl_qimen_stat.phase !== phaseUse) {
										player.storage.xlcj_zgl_qimen_stat = { phase: phaseUse, count: 0 };
									}
									player.removeMark('xlcj_jin', 1, false);
									player.storage.xlcj_zgl_qimen_stat.count += 1;
									if (!target || !target.isIn()) {
										event.finish();
										return;
									}
									if (!target.isLinked()) target.link(true);
									var skills = target.getSkills(null, false, false).filter(function (sk) {
										var info = get.info(sk);
										return info && !get.is.locked(sk, target) && !info.charlotte && !info.forever;
									});
									if (skills.length && target.tempBanSkill) {
										target.tempBanSkill(skills, { player: 'phaseAfter' });
									}
									if (game.xlcjVfx) game.xlcjVfx.seal(target, '封', 'ice');
									if (target.countCards('h') > player.countCards('h') && target.countCards('he') > 0) {
										target.chooseToDiscard('he', 1, true);
									}
								},
								ai: {
									order: 9,
									result: {
										target: -2,
									},
								},
							},

							xlcj_zgl_qimen_def: {
								audio: 'dcqingshi',
								sub: true,
								charlotte: true,
								forever: true,
								trigger: { target: 'useCardToTargeted' },
								filter: function (event, player) {
									if (!player.isIn() || !event.player || event.player == player) return false;
									var cp = _status.currentPhase;
									if (!cp || cp == player) return false;
									var ph = event.getParent('phase');
									if (player.storage.xlcj_zgl_qimen_def_phase === ph) return false;
									return true;
								},
								check: function (event, player) {
									return get.effect(player, event.card, event.player, player) < 0;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_zgl_qimen_def_phase = trigger.getParent('phase');
									trigger.getParent().excluded.add(player);
									if (game.xlcjVfx) game.xlcjVfx.seal(player, '阵', 'ice');
									game.log(player, '发动【奇门】，令', trigger.card, '对自己无效');
									if (player.isDamaged()) {
										event.qmChoose = true;
										player.chooseControl('摸一张牌', '回复1点体力').set('prompt', '奇门：选择一项执行').set('ai', function () {
											var p = _status.event.player;
											return p.hp <= 2 ? '回复1点体力' : '摸一张牌';
										});
									} else {
										event.qmChoose = false;
										player.draw(1);
										event.finish();
										return;
									}
									'step 1'
									if (event.qmChoose && result && result.control == '回复1点体力') {
										player.recover(1);
									} else {
										player.draw(1);
									}
								},
							},

							// ── 诸葛亮·星律：锁定技，免疫封印与延时锦囊 + 对本轮未受损/未失体力/未变上限的角色压制 ──
							xlcj_zgl_xinglv: {
								audio: 'ext:星落成烬:3',
								forever: true,
								locked: true,
								group: ['xlcj_zgl_xinglv_track', 'xlcj_zgl_xinglv_delay', 'xlcj_zgl_xinglv_unequip', 'xlcj_zgl_xinglv_respond', 'xlcj_zgl_xinglv_deter'],
								mod: {
									targetEnabled: function (card) {
										if (card && get.type(card) == 'delay') return false;
									},
								},
								ai: {
									unequip: true,
									skillTagFilter: function (player, tag, arg) {
										if (tag == 'unequip') {
											if (arg && arg.target) return game.xlcjIsXinglvTarget(player, arg.target);
											var ev = _status && _status.event;
											var t = ev && (ev.target || (ev.player != player ? ev.player : null));
											if (t) return game.xlcjIsXinglvTarget(player, t);
											return false;
										}
									},
								},
							},

							xlcj_zgl_xinglv_track: {
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								silent: true,
								popup: false,
								trigger: { global: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event) {
									return event.player && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									trigger.player.storage.xlcj_zgl_round_changed = game.roundNumber;
								},
							},

							xlcj_zgl_xinglv_delay: {
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { player: 'phaseJudgeBefore' },
								filter: function (event, player) {
									return player.isIn() && player.countCards('j') > 0;
								},
								content: function () {
									'step 0'
									var jcards = player.getCards('j');
									if (jcards && jcards.length) {
										player.discard(jcards);
									}
									trigger.cancel();
									if (game.xlcjVfx) game.xlcjVfx.seal(player, '律', 'gold');
									game.log(player, '触发【星律】，弃置判定区所有牌并跳过判定阶段');
								},
							},

							xlcj_zgl_xinglv_unequip: {
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCardToPlayered' },
								filter: function (event, player) {
									return Boolean(event.card && game.xlcjIsXinglvTarget(player, event.target));
								},
								content: function () {
									'step 0'
									var t = trigger.target;
									if (!t.storage.xlcj_zgl_unequip_cards) t.storage.xlcj_zgl_unequip_cards = [];
									t.storage.xlcj_zgl_unequip_cards.add(trigger.card);
									if (!t.hasSkill('xlcj_zgl_unequip_mark')) t.addSkill('xlcj_zgl_unequip_mark');
								},
							},

							xlcj_zgl_unequip_mark: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								silent: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									return Boolean(player.storage.xlcj_zgl_unequip_cards && player.storage.xlcj_zgl_unequip_cards.contains(event.card));
								},
								content: function () {
									'step 0'
									if (player.storage.xlcj_zgl_unequip_cards) {
										player.storage.xlcj_zgl_unequip_cards.remove(trigger.card);
										if (!player.storage.xlcj_zgl_unequip_cards.length) {
											delete player.storage.xlcj_zgl_unequip_cards;
											player.removeSkill('xlcj_zgl_unequip_mark');
										}
									}
								},
								ai: {
									unequip2: true,
								},
							},

							xlcj_zgl_xinglv_respond: {
								audio: 'dczhizhe',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { global: ['useCardAfter', 'respondAfter'] },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									if (!game.xlcjIsXinglvTarget(player, event.player)) return false;
									var cn = event.card.viewAs || event.card.name;
									if (cn != 'shan' && cn != 'wuxie') return false;
									if (event.respondTo && event.respondTo[0] === player) return true;
									if (cn == 'wuxie') {
										var p = event.getParent('useCard');
										if (p && p.player === player) return true;
									}
									return false;
								},
								content: function () {
									'step 0'
									var responder = trigger.player;
									if (responder.isIn() && responder.countCards('he') > 0) {
										event.xlNoCard = false;
										responder.chooseToDiscard('he', 1, '星律：弃置一张牌，否则 ' + get.translation(player) + ' 摸一张牌');
									} else {
										event.xlNoCard = true;
									}
									'step 1'
									if (event.xlNoCard || !result || !result.bool) {
										if (game.xlcjVfx) game.xlcjVfx.seal(trigger.player, '律', 'gold');
										player.draw(1);
									}
								},
							},

							xlcj_zgl_xinglv_deter: {
								audio: 'jsrgchushi',
								sub: true,
								charlotte: true,
								forever: true,
								forced: true,
								trigger: { global: 'phaseUseBegin' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									if (!game.xlcjIsXinglvTarget(player, event.player)) return false;
									return event.player.hp >= player.hp;
								},
								content: function () {
									'step 0'
									var actor = trigger.player;
									actor.chooseControl('失去1点体力', '本回合对其伤害-1').set('prompt', '星律：选择一项执行').set('ai', function () {
										var p = _status.event.player;
										return p.hp >= 4 ? '失去1点体力' : '本回合对其伤害-1';
									});
									'step 1'
									var actor = trigger.player;
									if (game.xlcjVfx) game.xlcjVfx.seal(actor, '律', 'gold');
									if (result && result.control == '失去1点体力') {
										actor.loseHp(1);
									} else {
										actor.storage.xlcj_zgl_weak_target = player;
										actor.addTempSkill('xlcj_zgl_xinglv_weak', { player: 'phaseAfter' });
									}
								},
							},

							xlcj_zgl_xinglv_weak: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								onremove: function (player) {
									delete player.storage.xlcj_zgl_weak_target;
								},
								trigger: { source: 'damageBegin4' },
								filter: function (event, player) {
									return event.num > 0 && event.player && event.player === player.storage.xlcj_zgl_weak_target;
								},
								content: function () {
									'step 0'
									trigger.num -= 1;
								},
							},

							// =================================================================
							// 烬·刘备（xlcj_liubei）全套技能
							// =================================================================

							// ── 刘备·烬攫：锁定技，受伤害/失体力/上限变化得「烬」并触发 2/4/7/9 档（起/谋/神刘备三声轮播） ──
							xlcj_lb_jinjue: {
								audio: 'ext:星落成烬:3',
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									game.trySkillAudio('xlcj_lb_jinjue', player, true);
									game.xlcjApplyJin(player, gainNum, 'lb');
								},
							},

							// 4 烬衍生 mod：出牌阶段杀次数上限 +1（动态挂载，不进武将 [3]）
							xlcj_lb_mile4_mod: {
								sub: true,
								charlotte: true,
								mod: {
									cardUsable: function (card, player, num) {
										if (typeof num != 'number') return num;
										if ((card.viewAs || card.name) == 'sha') return num + 1;
										return num;
									},
								},
							},

							// 4 烬衍生：每回合前 X 张基本牌或普通锦囊牌指定目标后结算两次（X 为已损体力，1~2）
							xlcj_lb_mile4_double: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCard' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || !event.targets || !event.targets.length) return false;
									var tp = get.type(event.card);
									if (tp != 'basic' && tp != 'trick') return false;
									var ph = event.getParent('phase') || 'global';
									var st = player.storage.xlcj_lb_m4_stat;
									var used = (st && st.phase === ph) ? st.count : 0;
									var limit = Math.min(2, Math.max(1, player.getDamagedHp()));
									return used < limit;
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase') || 'global';
									if (!player.storage.xlcj_lb_m4_stat || player.storage.xlcj_lb_m4_stat.phase !== ph) {
										player.storage.xlcj_lb_m4_stat = { phase: ph, count: 0 };
									}
									player.storage.xlcj_lb_m4_stat.count += 1;
									trigger.effectCount = (trigger.effectCount || 1) + 1;
									if (game.xlcjVfx) game.xlcjVfx.emberBurst(player, 1);
									game.log(player, '触发【烬攫】（4「烬」），令', trigger.card, '额外结算一次');
								},
							},

							// ── 刘备·携民：锁定技（可选发动），每名角色回合限一次，失 1 血令指定任意角色的牌无效，然后摸 1 或结算后获得 ──
							xlcj_lb_xiemin: {
								audio: 'ext:星落成烬:3',
								locked: true,
								forced: false,
								group: ['xlcj_lb_xiemin_collect'],
								trigger: { global: 'useCardToTargeted' },
								prompt2: function (event) {
									return '失去 1 点体力，令指定 ' + get.translation(event.target) + ' 的【' + get.translation(event.card) + '】无效，然后选择摸一张牌或结算后获得此牌';
								},
								filter: function (event, player) {
									if (!player.isIn() || player.hp <= 0 || !event.card) return false;
									var uc = event.getParent();
									if (!uc || uc.all_excluded) return false;
									var ph = event.getParent('phase') || 'global';
									return player.storage.xlcj_lb_xm_phase !== ph;
								},
								check: function (event, player) {
									if (player.hp <= 1 && event.target != player) return false;
									var att = get.attitude(player, event.target);
									var eff = get.effect(event.target, event.card, event.player, player);
									if (att > 0 && eff < 0) return true;
									if (att < 0 && eff < -1.5 && player.hp >= 3) return true;
									return false;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_lb_xm_phase = trigger.getParent('phase') || 'global';
									player.loseHp(1);
									'step 1'
									var uc = trigger.getParent();
									if (uc) {
										if (uc.targets) uc.targets.length = 0;
										uc.all_excluded = true;
									}
									if (game.xlcjVfx) game.xlcjVfx.seal(trigger.target || player, '民', 'gold');
									game.log(player, '发动【携民】，失去 1 点体力，令', trigger.card, '无效');
									if (!player.isIn()) {
										event.finish();
										return;
									}
									var hasCards = Boolean(uc && uc.cards && uc.cards.length);
									if (hasCards) {
										event.xmAsked = true;
										player.chooseControl('摸一张牌', '结算后获得此牌').set('prompt', '携民：选择一项执行').set('ai', function () {
											var c = _status.event.getTrigger().card;
											return (c && get.value(c) >= 6) ? '结算后获得此牌' : '摸一张牌';
										});
									} else {
										event.xmAsked = false;
										player.draw(1);
										event.finish();
										return;
									}
									'step 2'
									if (event.xmAsked && result && result.control == '结算后获得此牌') {
										var uc2 = trigger.getParent();
										if (uc2) {
											uc2.xlcj_lb_xm_collect = uc2.xlcj_lb_xm_collect || [];
											uc2.xlcj_lb_xm_collect.add(player);
										}
									} else {
										player.draw(1);
									}
								},
							},

							// 携民·收：无效牌结算结束后若仍在弃牌堆，则获得之
							xlcj_lb_xiemin_collect: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								direct: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									return Boolean(player.isIn() && event.xlcj_lb_xm_collect && event.xlcj_lb_xm_collect.contains(player) && event.cards && event.cards.length);
								},
								content: function () {
									'step 0'
									var gainCards = [];
									for (var i = 0; i < trigger.cards.length; i++) {
										var c = trigger.cards[i];
										var pos = c ? get.position(c, true) : null;
										if (pos == 'o' || pos == 'd') gainCards.push(c);
									}
									if (gainCards.length) {
										player.gain(gainCards, 'gain2');
										game.log(player, '【携民】结算后获得了', gainCards);
									}
								},
							},

							// ── 刘备·薪德：出牌阶段限两次，失 1 血摸 2 牌，给任意张牌，至少 2 张可视为无距用基本牌（每种牌名限一次）──
							xlcj_lb_xinde: {
								audio: 'ext:星落成烬:3',
								enable: 'phaseUse',
								usable: 2,
								filter: function (event, player) {
									return player.isIn() && player.hp > 0;
								},
								content: function () {
									'step 0'
									player.loseHp(1);
									'step 1'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									player.draw(2);
									'step 2'
									if (!player.isIn() || !player.countCards('he') || !game.hasPlayer(function (c) { return c != player && c.isIn(); })) {
										event.finish();
										return;
									}
									player.chooseCardTarget({
										prompt: '薪德：可将任意张牌交给一名其他角色（至少 2 张可视为使用一张基本牌）',
										position: 'he',
										selectCard: [1, Infinity],
										filterCard: true,
										filterTarget: function (card, pl, target) {
											return target != pl && target.isIn();
										},
										ai1: function (card) {
											if (ui.selected.cards.length >= 2) return 0;
											return 7 - get.value(card);
										},
										ai2: function (target) {
											var att = get.attitude(_status.event.player, target);
											return att > 0 ? att : 0;
										},
									});
									'step 3'
									if (!result || !result.bool || !result.cards || !result.cards.length || !result.targets || !result.targets.length) {
										event.finish();
										return;
									}
									event.xdGiven = result.cards.length;
									result.targets[0].gain(result.cards, player, 'giveAuto');
									player.line(result.targets[0], 'green');
									game.log(player, '发动【薪德】，将', get.cnNumber(event.xdGiven), '张牌交给了', result.targets[0]);
									if (event.xdGiven < 2) {
										event.finish();
										return;
									}
									event.xdPhase = event.getParent('phase') || 'global';
									var vlist = game.xlcjGetXindeBasicCards(player, event.xdPhase);
									if (!vlist.length) {
										event.finish();
										return;
									}
									player.chooseButton(['薪德：可视为使用一张基本牌（无距离限制，每种牌名每回合限一次）', [vlist, 'vcard']], false).set('ai', function (button) {
										return _status.event.player.getUseValue({ name: button.link[2], nature: button.link[3], isCard: true }, false, true);
									});
									'step 4'
									if (!result || !result.bool || !result.links || !result.links.length) {
										event.finish();
										return;
									}
									event.xdCard = { name: result.links[0][2], isCard: true };
									if (result.links[0][3]) event.xdCard.nature = result.links[0][3];
									player.chooseUseTarget(false, 'nodistance', event.xdCard);
									'step 5'
									if (result && result.bool && event.xdCard) {
										if (!player.storage.xlcj_lb_xd_used || player.storage.xlcj_lb_xd_used.phase !== event.xdPhase) {
											player.storage.xlcj_lb_xd_used = { phase: event.xdPhase, names: [] };
										}
										player.storage.xlcj_lb_xd_used.names.add(event.xdCard.name);
									}
								},
								ai: {
									order: 7,
									result: {
										player: function (player) {
											if (player.hp >= 3) return 2;
											if (player.hp == 2 && player.countCards('h') <= 2) return 1;
											return 0;
										},
									},
								},
							},

							// ── 刘备·昭烈：回合开始回血/卖血摸三 + 改火伤 + 造伤摸牌 + 前 Y 张杀/普通伤害锦囊无距强中 ──
							xlcj_lb_zhaolie: {
								audio: 'ext:星落成烬:3',
								forced: false,
								group: ['xlcj_lb_zhaolie_fire', 'xlcj_lb_zhaolie_draw', 'xlcj_lb_zhaolie_buff'],
								trigger: { player: 'phaseBegin' },
								filter: function (event, player) {
									if (!player.isIn()) return false;
									return (player.countMark('xlcj_jin') > 0 && player.isDamaged()) || player.hp > 0;
								},
								check: function (event, player) {
									return (player.countMark('xlcj_jin') > 0 && player.isDamaged()) || player.hp >= 3;
								},
								content: function () {
									'step 0'
									var opts = [];
									if (player.countMark('xlcj_jin') > 0 && player.isDamaged()) opts.push('移去1个「烬」并回复1点体力');
									if (player.hp > 0) opts.push('失去1点体力并摸三张牌');
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '昭烈：选择一项执行').set('ai', function () {
										var p = _status.event.player;
										var cs = _status.event.controls;
										if (p.hp <= 2 && cs.contains('移去1个「烬」并回复1点体力')) return '移去1个「烬」并回复1点体力';
										if (p.hp >= 3 && cs.contains('失去1点体力并摸三张牌')) return '失去1点体力并摸三张牌';
										if (cs.contains('移去1个「烬」并回复1点体力')) return '移去1个「烬」并回复1点体力';
										return 'cancel2';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									if (result.control == '移去1个「烬」并回复1点体力') {
										event.zlMode = 'heal';
										player.removeMark('xlcj_jin', 1, false);
										player.recover(1);
										event.finish();
										return;
									}
									event.zlMode = 'draw';
									player.loseHp(1);
									'step 2'
									if (event.zlMode == 'draw' && player.isIn()) {
										player.draw(3);
									}
								},
							},

							// 昭烈·炽炎：造成伤害时可改为火焰伤害
							xlcj_lb_zhaolie_fire: {
								audio: 'xlcj_lb_zhaolie',
								sub: true,
								charlotte: true,
								forced: false,
								trigger: { source: 'damageBegin1' },
								prompt2: '将此伤害改为火焰伤害',
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0 && event.nature != 'fire';
								},
								check: function (event) {
									if (event.player && event.player.hasEquip('tengjia')) return true;
									if (event.player && event.player.isLinked()) return true;
									return true;
								},
								content: function () {
									'step 0'
									trigger.nature = 'fire';
									if (game.xlcjVfx) game.xlcjVfx.strike(player, trigger.player, 'fire');
									game.log(player, '发动【昭烈】，将此伤害改为', '#r火焰伤害');
								},
							},

							// 昭烈·励军：造成伤害后可摸一张牌（每回合限当前体力值次且至多 3 次）
							xlcj_lb_zhaolie_draw: {
								audio: 'xlcj_lb_zhaolie',
								sub: true,
								charlotte: true,
								forced: false,
								trigger: { source: 'damageSource' },
								prompt2: '摸一张牌',
								filter: function (event, player) {
									if (!player.isIn() || (event.num || 0) <= 0) return false;
									var limit = Math.min(3, Math.max(0, player.hp));
									if (limit <= 0) return false;
									var ph = event.getParent('phase') || 'global';
									var st = player.storage.xlcj_lb_zl_draw_stat;
									var used = (st && st.phase === ph) ? st.count : 0;
									return used < limit;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase') || 'global';
									if (!player.storage.xlcj_lb_zl_draw_stat || player.storage.xlcj_lb_zl_draw_stat.phase !== ph) {
										player.storage.xlcj_lb_zl_draw_stat = { phase: ph, count: 0 };
									}
									player.storage.xlcj_lb_zl_draw_stat.count += 1;
									player.draw(1);
								},
							},

							// 昭烈·锐锋：每回合前 Y 张【杀】或普通伤害锦囊无距离限制且不可被响应（Y 为已损体力且至多 2）
							xlcj_lb_zhaolie_buff: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCard' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || !game.xlcjIsZhaolieCard(event.card)) return false;
									var limit = Math.min(2, player.getDamagedHp());
									if (limit <= 0) return false;
									var used = player.getHistory('useCard', function (evt) {
										return evt.card && game.xlcjIsZhaolieCard(evt.card);
									}).length;
									return used <= limit;
								},
								content: function () {
									'step 0'
									trigger.directHit.addArray(game.players);
									game.log(player, '触发【昭烈】，', trigger.card, '无距离限制且不可被响应');
								},
								mod: {
									targetInRange: function (card, player) {
										if (!card || !game.xlcjIsZhaolieCard(card)) return;
										var limit = Math.min(2, player.getDamagedHp());
										if (limit <= 0) return;
										var used = player.getHistory('useCard', function (evt) {
											return evt.card && game.xlcjIsZhaolieCard(evt.card);
										}).length;
										if (used < limit) return true;
									},
								},
							},

							// ── 刘备·龙怒：累计 9「烬」动态解锁，造伤得/耗烬 + 濒死回满限定技 ──
							xlcj_lb_longnu: {
								audio: 'ext:星落成烬:2',
								forced: false,
								group: ['xlcj_lb_longnu_dying'],
								trigger: { source: 'damageBegin2' },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									var opts = ['获得1个「烬」'];
									if (player.countMark('xlcj_jin') > 0) opts.push('移去1个「烬」，令此伤害+1');
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '龙怒：选择一项执行').set('ai', function () {
										var p = _status.event.player;
										var cs = _status.event.controls;
										if (cs.contains('移去1个「烬」，令此伤害+1') && p.countMark('xlcj_jin') >= 2) return '移去1个「烬」，令此伤害+1';
										return '获得1个「烬」';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									if (result.control == '移去1个「烬」，令此伤害+1') {
										player.removeMark('xlcj_jin', 1, false);
										trigger.num += 1;
										if (game.xlcjVfx) game.xlcjVfx.strike(player, trigger.player, 'fire');
										game.log(player, '发动【龙怒】，移去 1 个「烬」，此伤害 +1');
									} else {
										game.xlcjApplyJin(player, 1, 'lb');
									}
								},
							},

							// 龙怒·浴火：限定技，濒死弃全部手牌（无手牌亦可），体力回复至体力上限并摸两张牌
							xlcj_lb_longnu_dying: {
								audio: 'xlcj_lb_longnu',
								sub: true,
								limited: true,
								skillAnimation: true,
								animationColor: 'fire',
								mark: true,
								intro: { content: 'limited' },
								forced: false,
								trigger: { player: 'dying' },
								prompt2: '弃置所有手牌（无手牌亦可），将体力值回复至体力上限并摸两张牌',
								filter: function (event, player) {
									if (player.hp > 0) return false;
									if ((player.awakenedSkills && player.awakenedSkills.contains('xlcj_lb_longnu_dying')) || player.storage.xlcj_lb_longnu_dying) return false;
									return true;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									player.awakenSkill('xlcj_lb_longnu_dying');
									player.storage.xlcj_lb_longnu_dying = true;
									if (game.xlcjVfx) game.xlcjVfx.starfall(player, '龙怒浴火', '弃置所有手牌 · 体力回满 · 摸两张牌');
									var hs = player.getCards('h');
									if (hs.length > 0) {
										player.discard(hs);
									}
									'step 1'
									if (player.isIn() && player.hp < player.maxHp) {
										player.recover(player.maxHp - player.hp);
									}
									'step 2'
									if (player.isIn()) {
										player.draw(2);
									}
								},
								ai: {
									save: true,
									result: {
										player: 6,
									},
								},
							},

							// =================================================================
							// 烬·曹髦（xlcj_caomao）全套技能（全原创高联动极致爆发）
							// =================================================================

							// ── 标记壳：「裂」标记（破防、无距、强中、破裂二选一联动锚点） ──
							xlcj_lie: {
								intro: {
									name: '裂',
									markcount: function (storage, player) {
										return player ? player.countMark('xlcj_lie') : 0;
									},
									content: function () {
										return '烬·曹髦对其使用牌无视防具；累计 2/4「烬」后对其无距离限制且【杀】/【决斗】不可响应；受烬·曹髦伤害时可被移去触发「裂甲」或「逐锋」。';
									},
								},
							},

							// ── 曹髦·烬攫：锁定技，受伤害/失体力/上限变化得「烬」并触发 2/4/7/9 档；每轮限一次濒死耗 2 烬回 1 血摸 1 牌 ──
							xlcj_cm_jinjue: {
								audio: 'ext:星落成烬:3',
								group: ['xlcj_cm_jinjue_save'],
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									game.trySkillAudio('xlcj_cm_jinjue', player, true);
									game.xlcjApplyJin(player, gainNum, 'cm');
								},
							},

							// 烬攫·燃续：每轮限一次，濒死时可移去 2 个「烬」标记，回复 1 点体力并摸一张牌
							xlcj_cm_jinjue_save: {
								audio: 'xlcj_cm_jinjue',
								sub: true,
								charlotte: true,
								roundUsable: 1,
								forced: false,
								trigger: { player: 'dying' },
								prompt2: '移去 2 个「烬」标记，回复 1 点体力并摸一张牌（每轮限一次）',
								filter: function (event, player) {
									return player.isIn() && player.hp <= 0 && player.countMark('xlcj_jin') >= 2;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									player.removeMark('xlcj_jin', 2, false);
									if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
									if (game.xlcjVfx) game.xlcjVfx.milestone(player, '烬攫 · 燃烬续命', '移去 2 个「烬」 · 回复 1 点体力并摸一张牌');
									player.recover(1);
									'step 1'
									if (player.isIn()) {
										player.draw(1);
									}
								},
								ai: {
									save: true,
									result: {
										player: 5,
									},
								},
							},

							// 2 烬衍生 mod：对有「裂」标记的角色使用牌无距离限制（动态挂载，不进武将 [3]）
							xlcj_cm_mile2_mod: {
								sub: true,
								charlotte: true,
								mod: {
									targetInRange: function (card, player, target) {
										if (target && target.hasMark('xlcj_lie')) return true;
									},
								},
							},

							// 4 烬衍生 mod：出牌阶段使用【杀】次数上限 +1（动态挂载，不进武将 [3]）
							xlcj_cm_mile4_mod: {
								sub: true,
								charlotte: true,
								mod: {
									cardUsable: function (card, player, num) {
										if (typeof num != 'number') return num;
										if ((card.viewAs || card.name) == 'sha') return num + 1;
										return num;
									},
								},
							},

							// 4 烬衍生：对有「裂」标记的角色使用的【杀】和【决斗】不可被响应（动态挂载）
							xlcj_cm_mile4_hit: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCardToPlayered' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || !event.target) return false;
									if (!event.target.hasMark('xlcj_lie')) return false;
									var cn = event.card.viewAs || event.card.name;
									return cn == 'sha' || cn == 'juedou';
								},
								content: function () {
									'step 0'
									var parentUse = trigger.getParent();
									if (parentUse && parentUse.directHit) {
										parentUse.directHit.add(trigger.target);
									}
									game.log(player, '触发【烬攫】（4「烬」），对', trigger.target, '使用的', trigger.card, '不可被响应');
								},
							},

							// ── 曹髦·孤锋：破枷（清判定区）+ 淬锋（独立按钮：失血摸3挂裂）+ 拔剑（独立按钮：耗烬分色转杀/决斗/铁索，铁索挂裂） ──
							xlcj_cm_gufeng: {
								audio: 'ext:星落成烬:2',
								group: ['xlcj_cm_gufeng_pojia', 'xlcj_cm_gufeng_cuifeng', 'xlcj_cm_gufeng_bajian', 'xlcj_cm_gufeng_tiesuo'],
								mod: {
									targetInRange: function (card) {
										if (card && card.storage && card.storage.xlcj_cm_bajian_free) return true;
									},
									cardUsable: function (card, player, num) {
										if (card && card.storage && card.storage.xlcj_cm_bajian_free) return Infinity;
										if (typeof num != 'number') return num;
										return num;
									},
								},
							},

							// 孤锋·淬锋（独立出牌阶段按钮）：失 1 血摸 3 牌，令至多两名其他角色获「裂」（已有则横置并弃 1 牌）
							xlcj_cm_gufeng_cuifeng: {
								audio: 'ext:星落成烬:1',
								sub: true,
								enable: 'phaseUse',
								filter: function (event, player) {
									if (!player.isIn()) return false;
									var phaseUse = event.name == 'phaseUse' ? event : event.getParent('phaseUse');
									if (!phaseUse) return false;
									var st = player.storage.xlcj_cm_gf_stat;
									var cfUsed = (st && st.phase === phaseUse) ? st.cuifengUsed : 0;
									return cfUsed < 1;
								},
								content: function () {
									'step 0'
									var phaseUse = event.getParent('phaseUse');
									var stCf = game.xlcjEnsureCmGfStat(player, phaseUse);
									stCf.cuifengUsed += 1;
									player.loseHp(1);
									'step 1'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									player.draw(3);
									'step 2'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									var hasOther = game.hasPlayer(function (t) { return t != player && t.isIn(); });
									if (!hasOther) {
										event.finish();
										return;
									}
									player.chooseTarget('孤锋·淬锋：选择至多两名其他角色，令其获得「裂」（已有「裂」改为横置并弃置其一张牌）', [1, 2], function (card, pl, target) {
										return target != pl && target.isIn();
									}).set('ai', function (target) {
										return -get.attitude(_status.event.player, target) + (target.hasMark('xlcj_lie') ? 0.5 : 1.5);
									});
									'step 3'
									if (!result || !result.bool || !result.targets || !result.targets.length) {
										event.finish();
										return;
									}
									event.cmCfTargets = result.targets.slice(0);
									event.cmCfIdx = 0;
									'step 4'
									if (!event.cmCfTargets || event.cmCfIdx >= event.cmCfTargets.length) {
										event.finish();
										return;
									}
									var tgt = event.cmCfTargets[event.cmCfIdx];
									event.cmCfIdx += 1;
									if (tgt && tgt.isIn()) {
										player.line(tgt, 'fire');
										if (tgt.hasMark('xlcj_lie')) {
											if (!tgt.isLinked()) tgt.link(true);
											if (game.xlcjVfx) game.xlcjVfx.strike(player, tgt, 'fire');
											if (tgt.countCards('he') > 0) {
												player.discardPlayerCard(tgt, 'he', true, '孤锋·淬锋：该角色已有「裂」，弃置其一张牌');
											}
										} else {
											if (!tgt.hasSkill('xlcj_lie')) tgt.addSkill('xlcj_lie');
											tgt.addMark('xlcj_lie', 1, false);
											if (game.xlcjVfx) game.xlcjVfx.seal(tgt, '裂', 'gold');
											game.log(player, '令', tgt, '获得了', '#y【裂】', '标记');
										}
									}
									if (event.cmCfIdx < event.cmCfTargets.length) {
										event.goto(4);
									}
								},
								ai: {
									order: 9.5,
									result: {
										player: function (player) {
											var hasLie = game.hasPlayer(function (t) { return t != player && t.isIn() && t.hasMark('xlcj_lie'); });
											if (!hasLie || player.hp > 2) return 2;
											return 0.5;
										},
									},
								},
							},

							// 孤锋·拔剑（独立出牌阶段按钮）：耗 1「烬」或失 1 血（每回合失血限 2 次）分色转化（血辇免手牌），通过 oncard 在出牌瞬间结算费用与计次
							xlcj_cm_gufeng_bajian: {
								audio: 'ext:星落成烬:1',
								sub: true,
								enable: 'phaseUse',
								filter: function (event, player) {
									if (!player.isIn()) return false;
									var phaseUse = event.name == 'phaseUse' ? event : event.getParent('phaseUse');
									if (!phaseUse) return false;
									var ph = event.getParent('phase');
									var st = player.storage.xlcj_cm_gf_stat;
									var bjUsed = (st && st.phase === phaseUse) ? st.bajianUsed : 0;
									return bjUsed < 1 && game.xlcjCanCmBajian(player, ph);
								},
								content: function () {
									'step 0'
									var phaseUse = event.getParent('phaseUse');
									var ph = event.getParent('phase');
									game.xlcjEnsureCmGfStat(player, phaseUse);
									var zq = game.xlcjEnsureCmZqStat(player, ph);
									event.cmInXn = Boolean(ph && player.storage.xlcj_cm_xn_phase === ph);
									var canJin = player.countMark('xlcj_jin') >= 1;
									var hpLeft = Math.max(0, 2 - (zq.bloodBajianCount || 0));
									var canHp = player.hp > 0 && hpLeft > 0;
									if (!canJin && !canHp) {
										event.finish();
										return;
									}
									if (canJin && canHp) {
										var hpOpt = '失去1点体力（血刃·本回合剩' + hpLeft + '次）';
										event.cmHpOpt = hpOpt;
										player.chooseControl(['移去1个「烬」', hpOpt, 'cancel2'])
											.set('prompt', '孤锋·拔剑：选择发动代价')
											.set('ai', function () {
												var p = _status.event.player;
												var cs = _status.event.controls;
												if (p.hp >= 3) return cs[1];
												return cs[0];
											});
									} else {
										event.cmAutoCost = canJin ? 'jin' : 'hp';
									}
									'step 1'
									if (event.cmAutoCost) {
										event.cmBjCost = event.cmAutoCost;
									} else {
										if (!result || !result.control || result.control == 'cancel2') {
											event.finish();
											return;
										}
										event.cmBjCost = (result.control == event.cmHpOpt) ? 'hp' : 'jin';
									}
									if (event.cmInXn) {
										var allList = game.xlcjGetCmBajianCards(player, 'all');
										if (!allList.length) {
											event.finish();
											return;
										}
										player.chooseButton(['孤锋·拔剑（血辇超频）：选择视为使用的牌（无需手牌）', [allList, 'vcard']], false).set('ai', function (button) {
											var nm = button.link[2];
											if (nm == 'sha') return 6;
											if (nm == 'juedou') return 5;
											return 3;
										});
									} else {
										player.chooseCard('h', 1, false, '孤锋·拔剑：选择一张手牌（红→火杀/决斗，黑→雷杀/铁索连环）', function (card) {
											var pl = _status.event.player;
											var col = get.color(card, pl);
											if (col != 'red' && col != 'black') return false;
											return game.xlcjGetCmBajianCards(pl, col).length > 0;
										}).set('ai', function (card) {
											return 6 - get.value(card);
										});
									}
									'step 2'
									if (event.cmInXn) {
										if (!result || !result.bool || !result.links || !result.links.length) {
											event.finish();
											return;
										}
										var lk = result.links[0];
										event.cmVcard = { name: lk[2], isCard: true, storage: { xlcj_cm_bajian_free: true, xlcj_cm_bajian_cost: event.cmBjCost } };
										if (lk[3]) event.cmVcard.nature = lk[3];
										player.chooseUseTarget(event.cmVcard, false, 'nodistance')
											.set('addCount', false)
											.set('oncard', function (card, pl) {
												game.xlcjPayCmBajian(pl, card);
											});
									} else {
										if (!result || !result.bool || !result.cards || !result.cards.length) {
											event.finish();
											return;
										}
										event.cmRealCards = result.cards.slice(0);
										var cCol = get.color(event.cmRealCards[0], player);
										var cList = game.xlcjGetCmBajianCards(player, cCol);
										if (!cList.length) {
											event.finish();
											return;
										}
										player.chooseButton(['孤锋·拔剑：选择转化使用的牌', [cList, 'vcard']], false).set('ai', function (button) {
											var nm = button.link[2];
											if (nm == 'sha') return 6;
											if (nm == 'juedou') return 5;
											return 3;
										});
									}
									'step 3'
									if (event.cmInXn) {
										event.finish();
										return;
									}
									if (!result || !result.bool || !result.links || !result.links.length) {
										event.finish();
										return;
									}
									var lk2 = result.links[0];
									event.cmVcard = { name: lk2[2], isCard: true, storage: { xlcj_cm_bajian_free: true, xlcj_cm_bajian_cost: event.cmBjCost } };
									if (lk2[3]) event.cmVcard.nature = lk2[3];
									player.chooseUseTarget(event.cmVcard, event.cmRealCards, false, 'nodistance')
										.set('addCount', false)
										.set('oncard', function (card, pl) {
											game.xlcjPayCmBajian(pl, card);
										});
								},
								ai: {
									order: 8.5,
									result: {
										player: 1,
									},
								},
							},

							// 孤锋·铁索挂裂：使用任意【铁索连环】（含手牌实体与拔剑转化）指定其他角色为目标后，若其没有「裂」，令其获得「裂」
							xlcj_cm_gufeng_tiesuo: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCardToPlayered' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || !event.target || event.target == player || !event.target.isIn()) return false;
									if (event.target.hasMark('xlcj_lie')) return false;
									var cn = event.card.viewAs || event.card.name;
									return cn == 'tiesuo';
								},
								content: function () {
									'step 0'
									var t = trigger.target;
									if (t && t.isIn() && !t.hasMark('xlcj_lie')) {
										if (!t.hasSkill('xlcj_lie')) t.addSkill('xlcj_lie');
										t.addMark('xlcj_lie', 1, false);
										if (game.xlcjVfx) game.xlcjVfx.seal(t, '裂', 'gold');
										game.log(player, '触发【孤锋】，令', t, '获得了', '#y【裂】', '标记');
									}
								},
							},

							// 孤锋·破枷：判定阶段开始时有牌，可失1血或移去1「烬」清判定区并摸1牌
							xlcj_cm_gufeng_pojia: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								direct: true,
								trigger: { player: 'phaseJudgeBegin' },
								filter: function (event, player) {
									return player.isIn() && player.countCards('j') > 0;
								},
								content: function () {
									'step 0'
									var opts = ['失去1点体力'];
									if (player.countMark('xlcj_jin') >= 1) opts.push('移去1个「烬」');
									opts.push('cancel2');
									player.chooseControl(opts).set('prompt', '孤锋·破枷：弃置判定区所有牌并摸一张牌').set('ai', function () {
										var p = _status.event.player;
										var cs = _status.event.controls;
										if (p.hp <= 1 && cs.contains('移去1个「烬」')) return '移去1个「烬」';
										return '失去1点体力';
									});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									player.logSkill('xlcj_cm_gufeng_pojia');
									if (result.control == '移去1个「烬」') {
										player.removeMark('xlcj_jin', 1, false);
										if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
									} else {
										player.loseHp(1);
									}
									'step 2'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									var jcards = player.getCards('j');
									if (jcards && jcards.length) {
										player.discard(jcards);
									}
									if (game.xlcjVfx) game.xlcjVfx.seal(player, '破', 'gold');
									player.draw(1);
								},
							},

							// ── 曹髦·斩阙：对「裂」或横置无视防具 + 破裂二选一（裂甲/逐锋） + 击杀回血摸牌双重置 ──
							xlcj_cm_zhanque: {
								audio: 'ext:星落成烬:2',
								direct: true,
								group: ['xlcj_cm_zhanque_unequip', 'xlcj_cm_zhanque_after', 'xlcj_cm_zhanque_die'],
								trigger: { source: 'damageBegin1' },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0 && event.player && event.player.isIn() && event.player.hasMark('xlcj_lie');
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase') || _status.currentPhase || 'global';
									var zq = game.xlcjEnsureCmZqStat(player, ph);
									var inXn = Boolean(ph && player.storage.xlcj_cm_xn_phase === ph);
									event.cmZqPhase = ph;
									event.cmZqInXn = inXn;
									var bonus = (trigger.player.isLinked() || zq.zhufengCount > 0) ? 2 : 1;
									event.cmLiejiaBonus = bonus;
									var opts = ['裂甲（伤害+' + bonus + '，存活再弃1牌）'];
									if (inXn || zq.zhufengCount < 3) {
										opts.push('逐锋（摸1牌+重置拔剑+可横置1人并传「裂」）');
									}
									opts.push('cancel2');
									player.chooseControl(opts)
										.set('prompt', '斩阙：移去' + get.translation(trigger.player) + '的「裂」标记并选择一项')
										.set('cmTargetHp', trigger.player.hp)
										.set('cmTotalDmg', (trigger.num || 1) + bonus)
										.set('ai', function () {
											var p = _status.event.player;
											var cs = _status.event.controls;
											if (_status.event.cmTotalDmg >= _status.event.cmTargetHp) return cs[0];
											for (var i = 0; i < cs.length; i++) {
												if (cs[i].indexOf('逐锋') === 0 && (p.countMark('xlcj_jin') >= 1 || p.hp >= 3)) return cs[i];
											}
											return cs[0];
										});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									player.logSkill('xlcj_cm_zhanque', trigger.player);
									trigger.player.removeMark('xlcj_lie', 1, false);
									var zq2 = game.xlcjEnsureCmZqStat(player, event.cmZqPhase);
									zq2.lieRemoved += 1;
									if (event.cmZqInXn && player.isIn()) {
										player.draw(1);
									}
									if (zq2.lieRemoved % 2 === 0 && player.isIn() && player.isDamaged()) {
										player.recover(1);
										game.log(player, '触发【斩阙】（本回合累计移去 ', zq2.lieRemoved, ' 个「裂」），回复 1 点体力');
									}
									if (result.control.indexOf('裂甲') === 0) {
										event.cmZqChoice = 'liejia';
										trigger.num += event.cmLiejiaBonus;
										trigger._xlcj_cm_liejia_src = player;
										if (game.xlcjVfx) game.xlcjVfx.strike(player, trigger.player, 'fire');
										game.log(player, '发动【斩阙·裂甲】，移去', trigger.player, '的「裂」，此伤害 +', event.cmLiejiaBonus);
									} else {
										event.cmZqChoice = 'zhufeng';
										zq2.zhufengCount += 1;
										var zfPu = trigger.getParent('phaseUse');
										if (zfPu) {
											game.xlcjEnsureCmGfStat(player, zfPu).bajianUsed = 0;
										} else if (player.storage.xlcj_cm_gf_stat) {
											player.storage.xlcj_cm_gf_stat.bajianUsed = 0;
										}
										if (game.xlcjVfx) game.xlcjVfx.emberBurst(player, 2);
										game.log(player, '发动【斩阙·逐锋】，摸一张牌并重置了【孤锋·拔剑】的已用次数');
										player.draw(1);
									}
									'step 2'
									if (event.cmZqChoice != 'zhufeng' || !player.isIn()) {
										event.finish();
										return;
									}
									var canPass = game.hasPlayer(function (t) {
										return t != player && t.isIn() && (!t.isLinked() || !t.hasMark('xlcj_lie'));
									});
									if (!canPass) {
										event.finish();
										return;
									}
									player.chooseTarget('斩阙·逐锋：你可以令一名其他角色横置并获得「裂」标记', false, function (card, pl, target) {
										return target != pl && target.isIn() && (!target.isLinked() || !target.hasMark('xlcj_lie'));
									}).set('ai', function (target) {
										var att = -get.attitude(_status.event.player, target);
										if (att <= 0) return att;
										return att + (!target.hasMark('xlcj_lie') ? 2.5 : 0) + (!target.isLinked() ? 1.5 : 0);
									});
									'step 3'
									if (result && result.bool && result.targets && result.targets.length) {
										var lt = result.targets[0];
										if (lt && lt.isIn()) {
											player.line(lt, 'thunder');
											if (!lt.isLinked()) {
												lt.link(true);
												if (game.xlcjVfx) game.xlcjVfx.strike(player, lt, 'thunder');
											}
											if (!lt.hasMark('xlcj_lie')) {
												if (!lt.hasSkill('xlcj_lie')) lt.addSkill('xlcj_lie');
												lt.addMark('xlcj_lie', 1, false);
												if (game.xlcjVfx) game.xlcjVfx.seal(lt, '裂', 'gold');
												game.log(player, '通过【斩阙·逐锋】令', lt, '获得了', '#y【裂】', '标记');
											}
										}
									}
								},
							},

							// 斩阙·裂甲结算后弃牌：伤害结算完若目标仍存活，弃置其一张牌
							xlcj_cm_zhanque_after: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { source: 'damageSource' },
								filter: function (event, player) {
									return event._xlcj_cm_liejia_src === player && player.isIn() && event.player && event.player.isIn() && event.player.countCards('he') > 0;
								},
								content: function () {
									'step 0'
									player.discardPlayerCard(trigger.player, 'he', true, '斩阙·裂甲：弃置其一张牌');
								},
							},

							// 斩阙·破甲：对有「裂」或已横置的目标使用牌无视防具
							xlcj_cm_zhanque_unequip: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCardToPlayered' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card || !event.target || !event.target.isIn()) return false;
									return event.target.hasMark('xlcj_lie') || event.target.isLinked();
								},
								content: function () {
									'step 0'
									var t = trigger.target;
									if (!t.storage.xlcj_cm_unequip_cards) t.storage.xlcj_cm_unequip_cards = [];
									t.storage.xlcj_cm_unequip_cards.add(trigger.card);
									if (!t.hasSkill('xlcj_cm_unequip_mark')) t.addSkill('xlcj_cm_unequip_mark');
								},
							},

							xlcj_cm_unequip_mark: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								silent: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									return Boolean(player.storage.xlcj_cm_unequip_cards && player.storage.xlcj_cm_unequip_cards.contains(event.card));
								},
								content: function () {
									'step 0'
									if (player.storage.xlcj_cm_unequip_cards) {
										player.storage.xlcj_cm_unequip_cards.remove(trigger.card);
										if (!player.storage.xlcj_cm_unequip_cards.length) {
											delete player.storage.xlcj_cm_unequip_cards;
											player.removeSkill('xlcj_cm_unequip_mark');
										}
									}
								},
								ai: {
									unequip2: true,
								},
							},

							// 斩阙·斩将：杀死角色后回1血摸2牌并双重置淬锋与拔剑
							xlcj_cm_zhanque_die: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { global: 'dieAfter' },
								filter: function (event, player) {
									return player.isIn() && event.source === player;
								},
								content: function () {
									'step 0'
									var ph = trigger.getParent('phase') || _status.currentPhase;
									if (ph) player.storage.xlcj_cm_kill_phase = ph;
									var diePu = trigger.getParent('phaseUse');
									if (diePu) {
										var dieSt = game.xlcjEnsureCmGfStat(player, diePu);
										dieSt.cuifengUsed = 0;
										dieSt.bajianUsed = 0;
									} else if (player.storage.xlcj_cm_gf_stat) {
										player.storage.xlcj_cm_gf_stat.cuifengUsed = 0;
										player.storage.xlcj_cm_gf_stat.bajianUsed = 0;
									}
									if (game.xlcjVfx) game.xlcjVfx.milestone(player, '斩阙 · 斩将重置', '回复1点体力 · 摸两张牌 · 重置淬锋与拔剑');
									if (player.hp < player.maxHp) {
										player.recover(1);
									}
									'step 1'
									if (player.isIn()) {
										player.draw(2);
									}
								},
							},

							// ── 曹髦·血辇（9 烬衍生技，不进初始 [3]）：压血至1全场挂裂+双重置+本回合免手牌拔剑/逐锋无限/破裂摸1 ──
							xlcj_cm_xuenian: {
								audio: 'ext:星落成烬:2',
								enable: 'phaseUse',
								usable: 1,
								group: ['xlcj_cm_xuenian_end'],
								filter: function (event, player) {
									if (!player.isIn()) return false;
									return player.hp > 1 || player.countMark('xlcj_jin') >= 2;
								},
								content: function () {
									'step 0'
									event.cmXnPhase = event.getParent('phase');
									event.cmXnPhaseUse = event.getParent('phaseUse');
									if (player.hp > 1) {
										player.loseHp(player.hp - 1);
									} else {
										player.removeMark('xlcj_jin', 2, false);
										if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
									}
									'step 1'
									if (!player.isIn()) {
										event.finish();
										return;
									}
									var others = game.filterPlayer(function (t) { return t != player && t.isIn(); });
									for (var i = 0; i < others.length; i++) {
										var ot = others[i];
										if (!ot.hasSkill('xlcj_lie')) ot.addSkill('xlcj_lie');
										if (!ot.hasMark('xlcj_lie')) ot.addMark('xlcj_lie', 1, false);
										player.line(ot, 'fire');
									}
									var st = game.xlcjEnsureCmGfStat(player, event.cmXnPhaseUse);
									st.cuifengUsed = 0;
									st.bajianUsed = 0;
									player.storage.xlcj_cm_xn_phase = event.cmXnPhase;
									if (game.xlcjVfx) {
										game.xlcjVfx.starfall(player, '血辇登途', '全场挂「裂」 · 拔剑免手牌 · 逐锋无限 · 破裂摸牌');
										game.xlcjVfx.setAura(player, 'rage');
									}
									game.log(player, '发动【血辇】，令所有其他角色获得「裂」，重置【孤锋】并开启血辇超频');
								},
								ai: {
									order: 10,
									result: {
										player: function (player) {
											var enemies = game.countPlayer(function (t) {
												return t != player && t.isIn() && get.attitude(player, t) < 0;
											});
											return enemies >= 2 ? 2 : 1;
										},
									},
								},
							},

							// 血辇·凯旋：回合结束若本回合累计移去至少 3 个「裂」或杀死过角色，将体力回复至体力上限
							xlcj_cm_xuenian_end: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { player: 'phaseEnd' },
								filter: function (event, player) {
									if (!player.isIn() || player.hp >= player.maxHp) return false;
									var ph = event.getParent('phase');
									if (!ph || player.storage.xlcj_cm_xn_phase !== ph) return false;
									var zq = player.storage.xlcj_cm_zq_stat;
									var lieCnt = (zq && zq.phase === ph) ? zq.lieRemoved : 0;
									var killed = (player.storage.xlcj_cm_kill_phase === ph);
									return lieCnt >= 3 || killed;
								},
								content: function () {
									'step 0'
									if (game.xlcjVfx) game.xlcjVfx.milestone(player, '血辇 · 凯旋回满', '本回合破阵有成 · 体力回复至体力上限');
									player.recover(player.maxHp - player.hp);
								},
							},

							// =================================================================
							// 烬·曹植（xlcj_caozhi）全套技能（1/5 血 · 饮酒成诗 · 专属牌【笺】）
							// =================================================================

							// ── 标记壳：「酒诗」标记 ──
							xlcj_jiushi: {
								intro: {
									name: '酒诗',
									markcount: function (storage, player) {
										return player ? player.countMark('xlcj_jiushi') : 0;
									},
									content: function (storage, player) {
										var n = player ? player.countMark('xlcj_jiushi') : 0;
										return '当前拥有「酒诗」：' + n + ' 个<br>手牌上限 +' + n + '；出【杀】可耗 1 无距无次、耗 2 兼强中；【笺】「赋诗」摸牌数 =' + Math.min(5, n) + '。';
									},
								},
							},

							// ── 曹植·烬攫：锁定技，受伤害/失体力/上限变化得「烬」并触发 2/4/7/9 档 ──
							xlcj_cz_jinjue: {
								audio: 'ext:星落成烬:3',
								locked: true,
								forced: true,
								direct: true,
								trigger: { player: ['damageEnd', 'loseHpEnd', 'loseMaxHpEnd', 'gainMaxHpEnd'] },
								filter: function (event, player) {
									return player.isIn() && (event.num || 0) > 0;
								},
								content: function () {
									'step 0'
									var tn = trigger.name;
									var gainNum = (tn == 'loseMaxHp' || tn == 'gainMaxHp') ? 1 : (trigger.num || 0);
									game.trySkillAudio('xlcj_cz_jinjue', player, true);
									game.xlcjApplyJin(player, gainNum, 'cz');
								},
							},

							// 2 烬衍生：回合开始时随机获得一张基本牌（动态挂载）
							xlcj_cz_mile2_draw: {
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { player: 'phaseBegin' },
								filter: function (event, player) {
									return player.isIn();
								},
								content: function () {
									'step 0'
									var c = game.xlcjGetRandomBasicCard();
									if (c) player.gain(c, 'gain2');
								},
							},

							// 4 烬衍生：使用基本牌后摸一张牌；使用【酒】后本回合下一张非【酒】牌无距离和次数限制（动态挂载）
							xlcj_cz_mile4_buff: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCardAfter' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									return get.type(event.card) == 'basic';
								},
								content: function () {
									'step 0'
									var cn = trigger.card.viewAs || trigger.card.name;
									if (cn == 'jiu' && _status.currentPhase === player) {
										player.addTempSkill('xlcj_cz_mile4_next', 'phaseAfter');
										game.log(player, '触发【烬攫】（4「烬」），本回合下一张非【酒】牌无距离和次数限制');
									}
									player.draw(1);
								},
							},

							// 4 烬乘兴临时 mod：下一张非【酒】牌无距离和次数限制，使用后自动移除
							xlcj_cz_mile4_next: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								silent: true,
								trigger: { player: 'useCard1' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									return (event.card.viewAs || event.card.name) != 'jiu';
								},
								content: function () {
									'step 0'
									trigger.addCount = false;
									player.removeSkill('xlcj_cz_mile4_next');
								},
								mod: {
									targetInRange: function (card) {
										if (card && (card.viewAs || card.name) != 'jiu') return true;
									},
									cardUsable: function (card, player, num) {
										if (card && (card.viewAs || card.name) != 'jiu') return Infinity;
										if (typeof num != 'number') return num;
										return num;
									},
								},
							},

							// ── 曹植·酒诗：轮初获酒 + 无限饮酒摸牌得标记 + 以诗催锋 + 濒死醉卧 + 出牌阶段自斟 ──
							xlcj_cz_jiushi: {
								audio: 'ext:星落成烬:3',
								group: ['xlcj_cz_jiushi_round', 'xlcj_cz_jiushi_drink', 'xlcj_cz_jiushi_sha', 'xlcj_cz_jiushi_dying', 'xlcj_cz_jiushi_self'],
								mod: {
									cardUsable: function (card, player, num) {
										var cn = card ? (card.viewAs || card.name) : '';
										if (cn == 'jiu') return Infinity;
										if (cn == 'sha' && player && player.countMark('xlcj_jiushi') > 0) return Infinity;
										if (typeof num != 'number') return num;
										return num;
									},
									targetInRange: function (card, player) {
										var cn = card ? (card.viewAs || card.name) : '';
										if (cn == 'sha' && player && player.countMark('xlcj_jiushi') > 0) return true;
									},
								},
							},

							// 酒诗·赐酒：每轮开始时获得一张【酒】（优先牌堆/弃牌堆，无则生成）
							xlcj_cz_jiushi_round: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { global: 'roundStart' },
								filter: function (event, player) {
									return player.isIn();
								},
								content: function () {
									'step 0'
									var c = get.cardPile2('jiu') || get.discardPile('jiu') || game.createCard2('jiu', 'spade', 9);
									game.xlcjMarkCzJiushi(player);
									player.gain(c, 'gain2');
								},
							},

							// 酒诗·成诗：场上有角色使用【酒】后，摸一张牌并获得 1 个「酒诗」标记
							xlcj_cz_jiushi_drink: {
								audio: 'xlcj_cz_jiushi_round',
								sub: true,
								charlotte: true,
								forced: true,
								direct: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									return player.isIn() && event.card && (event.card.viewAs || event.card.name) == 'jiu';
								},
								content: function () {
									'step 0'
									var pName = (trigger.getParent && trigger.getParent()) ? trigger.getParent().name : '';
									if (trigger.player == player && pName != 'xlcj_cz_jiushi_self' && pName != 'xlcj_cz_jiushi_dying') {
										player.logSkill('xlcj_cz_jiushi_drink');
									} else {
										game.log(player, '触发了', '#g【酒诗】');
									}
									if (!player.hasSkill('xlcj_jiushi')) player.addSkill('xlcj_jiushi');
									player.addMark('xlcj_jiushi', 1, false);
									game.xlcjMarkCzJiushi(player);
									if (game.xlcjVfx) game.xlcjVfx.czDrink(player);
									player.draw(1);
								},
							},

							// 酒诗·催锋：使用【杀】时可移去 1 个「酒诗」无距无次，或移去 2 个「酒诗」兼不可被响应
							xlcj_cz_jiushi_sha: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								direct: true,
								trigger: { player: 'useCard' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									return (event.card.viewAs || event.card.name) == 'sha' && player.countMark('xlcj_jiushi') >= 1;
								},
								content: function () {
									'step 0'
									var marks = player.countMark('xlcj_jiushi');
									var outRange = false;
									if (trigger.targets && trigger.targets.length && !player.hasSkill('xlcj_cz_mile4_next')) {
										var ar = player.getAttackRange();
										for (var i = 0; i < trigger.targets.length; i++) {
											if (get.distance(player, trigger.targets[i]) > ar) {
												outRange = true;
												break;
											}
										}
									}
									var shaStat = (player.getStat && player.getStat('card') && player.getStat('card').sha) || 0;
									var hasZhuge = Boolean(player.countCards && player.countCards('e', 'zhuge') > 0);
									var overCount = Boolean(trigger.addCount !== false && shaStat > 1 && !hasZhuge && !player.hasSkill('xlcj_cz_mile4_next'));
									var mustPay = outRange || overCount;
									var opts = ['移去1个「酒诗」（无距无次）'];
									if (marks >= 2) opts.push('移去2个「酒诗」（无距无次+不可响应）');
									if (!mustPay) opts.push('cancel2');
									player.chooseControl(opts)
										.set('prompt', mustPay ? '酒诗·以诗催锋：此【杀】超出距离或次数上限，须至少移去 1 个「酒诗」' : '酒诗·以诗催锋：可移去 1~2 个「酒诗」强化此【杀】')
										.set('ai', function () {
											var cs = _status.event.controls;
											if (cs.contains('移去2个「酒诗」（无距无次+不可响应）')) return '移去2个「酒诗」（无距无次+不可响应）';
											return cs[0];
										});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										event.finish();
										return;
									}
									var pay = result.control.indexOf('2个') >= 0 ? 2 : 1;
									player.logSkill('xlcj_cz_jiushi_sha');
									player.removeMark('xlcj_jiushi', pay, false);
									game.xlcjMarkCzJiushi(player);
									if (trigger.addCount !== false && player.getStat && player.getStat('card') && player.getStat('card').sha > 0) {
										player.getStat('card').sha -= 1;
									}
									trigger.addCount = false;
									if (game.xlcjVfx && trigger.targets && trigger.targets.length) {
										for (var k = 0; k < trigger.targets.length; k++) {
											game.xlcjVfx.czSlash(player, trigger.targets[k], pay);
										}
									}
									if (pay >= 2) {
										if (trigger.directHit && trigger.targets) {
											trigger.directHit.addArray(trigger.targets);
										}
										game.log(player, '移去 2 个「酒诗」，此【杀】无距离次数限制且不可被响应');
									} else {
										game.log(player, '移去 1 个「酒诗」，此【杀】无距离和次数限制');
									}
								},
							},

							// 酒诗·醉卧：每轮限一次，濒死时可视为使用一张【酒】
							xlcj_cz_jiushi_dying: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								roundUsable: 1,
								forced: false,
								trigger: { player: 'dying' },
								prompt2: '视为使用一张【酒】（每轮限一次）',
								filter: function (event, player) {
									return player.isIn() && player.hp <= 0;
								},
								check: function () {
									return true;
								},
								content: function () {
									'step 0'
									game.xlcjMarkCzJiushi(player);
									if (game.xlcjVfx) game.xlcjVfx.milestone(player, '酒诗 · 醉卧续命', '濒死视为使用一张【酒】');
									player.useCard({ name: 'jiu', isCard: true }, player, false);
								},
								ai: {
									save: true,
									result: {
										player: 5,
									},
								},
							},

							// 酒诗·自斟（出牌阶段按钮）：每回合限一次，失 1 血 / 失 1 上限 / 耗 1 烬，视为使用一张【酒】
							xlcj_cz_jiushi_self: {
								audio: 'xlcj_cz_jiushi_dying',
								sub: true,
								enable: 'phaseUse',
								usable: 1,
								filter: function (event, player) {
									if (!player.isIn()) return false;
									return player.hp > 0 || player.maxHp > 1 || player.countMark('xlcj_jin') >= 1;
								},
								content: function () {
									'step 0'
									var opts = [];
									if (player.maxHp > 1) opts.push('失去1点体力上限');
									if (player.countMark('xlcj_jin') >= 1) opts.push('移去1个「烬」');
									if (player.hp > 0) opts.push('失去1点体力');
									opts.push('cancel2');
									player.chooseControl(opts)
										.set('prompt', '酒诗·自斟：选择代价，视为使用一张【酒】')
										.set('ai', function () {
											var p = _status.event.player;
											var cs = _status.event.controls;
											if (p.hp >= 2 && cs.contains('失去1点体力')) return '失去1点体力';
											if (p.maxHp > 2 && cs.contains('失去1点体力上限')) return '失去1点体力上限';
											if (cs.contains('移去1个「烬」')) return '移去1个「烬」';
											return cs[0];
										});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_jiushi_self > 0) {
											player.getStat('skill').xlcj_cz_jiushi_self -= 1;
										}
										event.finish();
										return;
									}
									game.xlcjMarkCzJiushi(player);
									if (result.control == '失去1点体力上限') {
										player.loseMaxHp(1);
									} else if (result.control == '移去1个「烬」') {
										player.removeMark('xlcj_jin', 1, false);
										if (game.xlcjUi) game.xlcjUi.syncPlayer(player);
									} else {
										player.loseHp(1);
									}
									'step 2'
									if (player.isIn()) {
										player.useCard({ name: 'jiu', isCard: true }, player, false);
									}
								},
								ai: {
									order: 9.2,
									result: {
										player: function (player) {
											if (player.countCards('h', 'sha') > 0 || player.countCards('h', 'xlcj_jian') > 0) return 2;
											return player.maxHp > 2 ? 1.5 : 0.5;
										},
									},
								},
							},

							// ── 曹植·醉墨：开局注牌（5【笺】+10【酒】）+ 免疫【笺】/酒后下牌 + 手牌上限+X + 寻笺 ──
							xlcj_cz_zuimo: {
								audio: 'ext:星落成烬:3',
								locked: true,
								group: ['xlcj_cz_zuimo_init', 'xlcj_cz_zuimo_shield', 'xlcj_cz_zuimo_xunjian'],
								mod: {
									maxHandcard: function (player, num) {
										return num + player.getDamagedHp() + player.countMark('xlcj_jiushi');
									},
									targetEnabled: function (card, player, target) {
										if (!card || !target || player == target) return;
										var cn = card.viewAs || card.name;
										if (cn == 'xlcj_jian') return false;
										if (cn != 'jiu' && player && player.hasSkill('xlcj_cz_no_target')) return false;
									},
								},
							},

							// 醉墨·注牌：游戏开始时将 5 张【笺】与 10 张【酒】洗入牌堆
							xlcj_cz_zuimo_init: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { global: 'phaseBefore', player: 'enterGame' },
								filter: function (event, player) {
									return player.isIn() && (event.name != 'phase' || game.phaseNumber == 0) && !player.storage.xlcj_cz_pile_inited;
								},
								content: function () {
									'step 0'
									player.storage.xlcj_cz_pile_inited = true;
									var jianDefs = [['heart', 7], ['diamond', 7], ['club', 7], ['spade', 7], ['heart', 1]];
									var jiuDefs = [
										['spade', 3], ['spade', 9], ['club', 3], ['club', 9], ['diamond', 9],
										['spade', 3], ['club', 9], ['diamond', 9], ['heart', 9], ['spade', 9],
									];
									for (var i = 0; i < jianDefs.length; i++) {
										var jc = game.createCard2('xlcj_jian', jianDefs[i][0], jianDefs[i][1]);
										ui.cardPile.insertBefore(jc, ui.cardPile.childNodes[get.rand(0, ui.cardPile.childNodes.length)]);
									}
									for (var j = 0; j < jiuDefs.length; j++) {
										var wc = game.createCard2('jiu', jiuDefs[j][0], jiuDefs[j][1]);
										ui.cardPile.insertBefore(wc, ui.cardPile.childNodes[get.rand(0, ui.cardPile.childNodes.length)]);
									}
									game.broadcastAll(function () {
										if (lib.inpile) {
											lib.inpile.add('xlcj_jian');
											lib.inpile.add('jiu');
										}
									});
									if (game.updateRoundNumber) game.updateRoundNumber();
									if (game.xlcjVfx) {
										game.xlcjVfx.czIntro(player);
										game.xlcjVfx.setAura(player, 'cz-base');
									}
									game.log(player, '发动【醉墨】，将 5 张', '#g【笺】', '与 10 张', '#g【酒】', '洗入了牌堆');
								},
							},

							// 醉墨·墨护：其他角色使用【酒】后，给其附加临时标记使本回合下一张非【酒】牌无法指定曹植
							xlcj_cz_zuimo_shield: {
								audio: 'ext:星落成烬:1',
								sub: true,
								charlotte: true,
								forced: true,
								trigger: { global: 'useCardAfter' },
								filter: function (event, player) {
									if (!player.isIn() || !event.player || event.player == player || !event.player.isIn() || !event.card) return false;
									return (event.card.viewAs || event.card.name) == 'jiu';
								},
								content: function () {
									'step 0'
									trigger.player.addTempSkill('xlcj_cz_no_target', 'phaseAfter');
									if (game.xlcjVfx) game.xlcjVfx.czShield(player);
								},
							},

							// 墨护·禁指（挂在其他角色身上的透明临时标记）
							xlcj_cz_no_target: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								silent: true,
								trigger: { player: 'useCardAfter' },
								filter: function (event) {
									return Boolean(event.card && (event.card.viewAs || event.card.name) != 'jiu');
								},
								content: function () {
									'step 0'
									player.removeSkill('xlcj_cz_no_target');
								},
							},

							// 醉墨·寻笺（出牌阶段按钮）：限一次，耗 2「酒诗」或弃 2 牌检索【笺】（无则摸 2 张【酒】）
							xlcj_cz_zuimo_xunjian: {
								audio: 'ext:星落成烬:1',
								sub: true,
								enable: 'phaseUse',
								usable: 1,
								filter: function (event, player) {
									if (!player.isIn()) return false;
									return player.countMark('xlcj_jiushi') >= 2 || player.countCards('he') >= 2;
								},
								content: function () {
									'step 0'
									var opts = [];
									if (player.countMark('xlcj_jiushi') >= 2) opts.push('移去2个「酒诗」');
									if (player.countCards('he') >= 2) opts.push('弃置两张牌');
									opts.push('cancel2');
									player.chooseControl(opts)
										.set('prompt', '醉墨·寻笺：选择代价，检索一张【笺】（全场无则获两张【酒】）')
										.set('ai', function () {
											var p = _status.event.player;
											var cs = _status.event.controls;
											if (p.countMark('xlcj_jiushi') >= 4 && cs.contains('移去2个「酒诗」')) return '移去2个「酒诗」';
											if (p.countCards('he') >= 4 && cs.contains('弃置两张牌')) return '弃置两张牌';
											return cs[0];
										});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_zuimo_xunjian > 0) {
											player.getStat('skill').xlcj_cz_zuimo_xunjian -= 1;
										}
										event.finish();
										return;
									}
									if (result.control == '弃置两张牌') {
										event.czXjDiscard = true;
										player.chooseToDiscard('he', 2, false, '醉墨·寻笺：选择弃置两张牌');
									} else {
										event.czXjDiscard = false;
										player.removeMark('xlcj_jiushi', 2, false);
									}
									'step 2'
									if (event.czXjDiscard && (!result || !result.bool)) {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_zuimo_xunjian > 0) {
											player.getStat('skill').xlcj_cz_zuimo_xunjian -= 1;
										}
										event.finish();
										return;
									}
									if (!player.isIn()) {
										event.finish();
										return;
									}
									var found = get.cardPile2('xlcj_jian') || get.discardPile('xlcj_jian');
									if (!found) {
										var others = game.filterPlayer(function (t) { return t != player && t.isIn(); });
										for (var i = 0; i < others.length; i++) {
											var hs = others[i].getCards('h', 'xlcj_jian');
											if (hs && hs.length) {
												found = hs[0];
												break;
											}
										}
									}
									if (found) {
										if (game.xlcjVfx) game.xlcjVfx.czPaperBurst(player, 6);
										player.gain(found, 'gain2');
									} else {
										var wines = [];
										for (var w = 0; w < 2; w++) {
											var wc = get.cardPile2(function (c) { return c.name == 'jiu' && !wines.contains(c); })
												|| get.discardPile(function (c) { return c.name == 'jiu' && !wines.contains(c); });
											if (wc) wines.push(wc);
										}
										if (wines.length) {
											if (game.xlcjVfx) game.xlcjVfx.czDrink(player);
											player.gain(wines, 'gain2');
										}
									}
								},
								ai: {
									order: 8.8,
									result: {
										player: 1.5,
									},
								},
							},

							// ── 曹植·作笺（9 烬解锁衍生技，不进初始 [3]）：挥毫落纸（限2次印强中【笺】并封手牌或封技能）+ 七步绝章双效 ──
							xlcj_cz_zuojian: {
								audio: 'ext:星落成烬:3',
								enable: 'phaseUse',
								usable: 2,
								group: ['xlcj_cz_zuojian_hit'],
								filter: function (event, player) {
									if (!player.isIn()) return false;
									return player.countMark('xlcj_jin') >= 1 || player.countMark('xlcj_jiushi') >= 2;
								},
								content: function () {
									'step 0'
									var opts = [];
									if (player.countMark('xlcj_jin') >= 1) opts.push('移去1个「烬」');
									if (player.countMark('xlcj_jiushi') >= 2) opts.push('移去2个「酒诗」');
									opts.push('cancel2');
									player.chooseControl(opts)
										.set('prompt', '作笺·挥毫落纸：选择代价，视为使用无距且不可响应的【笺】')
										.set('ai', function () {
											var p = _status.event.player;
											var cs = _status.event.controls;
											if (p.countMark('xlcj_jiushi') >= 4 && cs.contains('移去2个「酒诗」')) return '移去2个「酒诗」';
											return cs[0];
										});
									'step 1'
									if (!result || !result.control || result.control == 'cancel2') {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_zuojian > 0) {
											player.getStat('skill').xlcj_cz_zuojian -= 1;
										}
										event.finish();
										return;
									}
									event.czZjCost = (result.control == '移去2个「酒诗」') ? 'jiushi' : 'jin';
									player.chooseControl(['封手牌（本回合不能使用/打出手牌）', '封技能（本回合所有技能失效）', 'cancel2'])
										.set('prompt', '作笺·挥毫落纸：选择为【笺】其他目标附加的效果')
										.set('ai', function () {
											return '封手牌（本回合不能使用/打出手牌）';
										});
									'step 2'
									if (!result || !result.control || result.control == 'cancel2') {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_zuojian > 0) {
											player.getStat('skill').xlcj_cz_zuojian -= 1;
										}
										event.finish();
										return;
									}
									event.czZjDebuff = (result.control.indexOf('封手牌') === 0) ? 'hand' : 'skill';
									var vcard = {
										name: 'xlcj_jian',
										isCard: true,
										storage: {
											xlcj_cz_huihao: true,
											xlcj_cz_huihao_cost: event.czZjCost,
											xlcj_cz_huihao_debuff: event.czZjDebuff,
										},
									};
									player.chooseUseTarget(vcard, false, 'nodistance')
										.set('addCount', false)
										.set('oncard', function (card, pl) {
											game.xlcjPayCzZuojian(pl, card);
										});
									'step 3'
									if (!result || !result.bool) {
										if (player.getStat && player.getStat('skill') && player.getStat('skill').xlcj_cz_zuojian > 0) {
											player.getStat('skill').xlcj_cz_zuojian -= 1;
										}
									}
								},
								ai: {
									order: 9.6,
									result: {
										player: 2,
									},
								},
							},

							// 作笺·强袭：挥毫落纸视为使用的【笺】不可被响应
							xlcj_cz_zuojian_hit: {
								sub: true,
								charlotte: true,
								forced: true,
								popup: false,
								trigger: { player: 'useCard' },
								filter: function (event, player) {
									if (!player.isIn() || !event.card) return false;
									return Boolean(event.card.storage && event.card.storage.xlcj_cz_huihao);
								},
								content: function () {
									'step 0'
									if (trigger.directHit) {
										trigger.directHit.addArray(game.players);
									}
									game.log(player, '触发【作笺】，此【笺】不可被响应');
								},
							},

							// 作笺·封手：本回合不能使用或打出手牌
							xlcj_cz_ban_hand: {
								sub: true,
								charlotte: true,
								mark: true,
								intro: {
									content: '本回合不能使用或打出手牌',
								},
								mod: {
									cardEnabled2: function (card) {
										if (get.position(card) == 'h') return false;
									},
									cardRespondable: function (card) {
										if (get.position(card) == 'h') return false;
									},
								},
							},
						},
					};
				});

				// ---- 注册专属普通锦囊牌【笺】（xlcj_jian，幂等）----
				if (lib.translate) {
					if (lib.translate.xlcj_jian === undefined) lib.translate.xlcj_jian = '笺';
					if (lib.translate.xlcj_jian_bg === undefined) lib.translate.xlcj_jian_bg = '笺';
					if (lib.translate.xlcj_jian_info === undefined) {
						lib.translate.xlcj_jian_info = '专属普通锦囊牌。出牌阶段，对一名角色使用，选择一项：1. 赋诗：令其摸 X 张牌并回复 1 点体力（X 为使用者的「酒诗」标记数，至多为 5），或令其摸两张牌；2. 讨逆：弃置其区域内至多两张牌并对其造成 1 点火焰伤害（若使用者本回合发动过【酒诗】，此伤害额外 +Y，Y 为本回合已使用【酒】数且至多为 2）。';
					}
				}
				if (lib.card && lib.card.xlcj_jian === undefined) {
					lib.card.xlcj_jian = {
						audio: false,
						fullimage: true,
						image: 'ext:星落成烬/xlcj_jian.png',
						type: 'trick',
						enable: true,
						selectTarget: 1,
						filterTarget: function (card, player, target) {
							return Boolean(target && target.isIn());
						},
						content: function () {
							'step 0'
							event.czHasZuojian = Boolean(player && player.hasSkill('xlcj_cz_zuojian'));
							event.czJiuCount = game.xlcjGetCzJiuUsed(player);
							event.czHuihaoDebuff = (card && card.storage && card.storage.xlcj_cz_huihao_debuff) || null;
							var opts = [];
							if (event.czHasZuojian) opts.push('七步绝章：赋诗 + 讨逆（双效）');
							opts.push('赋诗（摸牌/回血）');
							opts.push('讨逆（弃牌+火伤）');
							player.chooseControl(opts)
								.set('prompt', '【笺】：选择执行效果')
								.set('czMainTarget', target)
								.set('ai', function () {
									var p = _status.event.player;
									var t = _status.event.czMainTarget;
									var cs = _status.event.controls;
									if (cs.contains('七步绝章：赋诗 + 讨逆（双效）')) return '七步绝章：赋诗 + 讨逆（双效）';
									if (t == p || get.attitude(p, t) > 0) return '赋诗（摸牌/回血）';
									return '讨逆（弃牌+火伤）';
								});
							'step 1'
							var ctrl = (result && result.control) || '讨逆（弃牌+火伤）';
							event.czDoFushi = false;
							event.czDoTaoni = false;
							event.czFushiTarget = null;
							event.czTaoniTarget = null;
							event.czPickSecond = null;
							if (ctrl.indexOf('七步绝章') === 0) {
								event.czDoFushi = true;
								event.czDoTaoni = true;
								if (!event.czHuihaoDebuff && lib.config && lib.config.background_speak) {
									game.playAudio('..', 'extension', '星落成烬', 'xlcj_cz_zuojian2');
								}
								if (target == player || get.attitude(player, target) > 0) {
									event.czFushiTarget = target;
									event.czPickSecond = 'taoni';
									player.chooseTarget('作笺·七步绝章：选择「讨逆」的目标（弃牌+火伤）', false, function (c, pl, t) {
										return t && t.isIn();
									}).set('ai', function (t) {
										return -get.attitude(_status.event.player, t);
									});
								} else {
									event.czTaoniTarget = target;
									event.czPickSecond = 'fushi';
									player.chooseTarget('作笺·七步绝章：选择「赋诗」的目标（摸牌/回血）', false, function (c, pl, t) {
										return t && t.isIn();
									}).set('ai', function (t) {
										var p = _status.event.player;
										if (t == p) return 10;
										return get.attitude(p, t);
									});
								}
							} else if (ctrl.indexOf('赋诗') === 0) {
								event.czDoFushi = true;
								event.czFushiTarget = target;
							} else {
								event.czDoTaoni = true;
								event.czTaoniTarget = target;
							}
							'step 2'
							if (event.czPickSecond) {
								if (result && result.bool && result.targets && result.targets.length) {
									if (event.czPickSecond == 'taoni') event.czTaoniTarget = result.targets[0];
									else event.czFushiTarget = result.targets[0];
								} else {
									if (event.czPickSecond == 'taoni') event.czDoTaoni = false;
									else event.czDoFushi = false;
								}
							}
							if (!event.czDoFushi || !event.czFushiTarget || !event.czFushiTarget.isIn()) {
								event.goto(4);
								return;
							}
							var x = Math.min(5, player.countMark('xlcj_jiushi'));
							var zjBonus = event.czHasZuojian ? Math.min(2, event.czJiuCount) : 0;
							event.czDrawA = x + zjBonus;
							event.czDrawB = 2 + zjBonus;
							var optA = (event.czDrawA > 0 ? ('摸' + event.czDrawA + '张牌并回复1点体力') : '回复1点体力');
							var optB = '摸' + event.czDrawB + '张牌';
							event.czOptA = optA;
							player.chooseControl([optA, optB])
								.set('prompt', '【笺·赋诗】：为 ' + get.translation(event.czFushiTarget) + ' 选择一项')
								.set('czFsTarget', event.czFushiTarget)
								.set('czDa', event.czDrawA)
								.set('czDb', event.czDrawB)
								.set('ai', function () {
									var ft = _status.event.czFsTarget;
									var cs = _status.event.controls;
									if (ft && ft.isDamaged() && (_status.event.czDa >= 1 || ft.hp <= 2)) return cs[0];
									if (_status.event.czDa >= _status.event.czDb) return cs[0];
									return cs[1];
								});
							'step 3'
							if (event.czFushiTarget && event.czFushiTarget.isIn()) {
								var ft = event.czFushiTarget;
								if (game.xlcjVfx) game.xlcjVfx.czFushi(ft);
								if (result && result.control == event.czOptA) {
									if (event.czDrawA > 0) ft.draw(event.czDrawA);
									if (ft.isDamaged()) ft.recover(1);
								} else {
									if (event.czDrawB > 0) ft.draw(event.czDrawB);
								}
							}
							'step 4'
							if (!event.czDoTaoni || !event.czTaoniTarget || !event.czTaoniTarget.isIn()) {
								event.goto(6);
								return;
							}
							var tt = event.czTaoniTarget;
							if (tt.countCards('hej') > 0) {
								player.discardPlayerCard(tt, 'hej', [1, Math.min(2, tt.countCards('hej'))], false, '【笺·讨逆】：弃置其区域内至多两张牌');
							}
							'step 5'
							if (event.czDoTaoni && event.czTaoniTarget && event.czTaoniTarget.isIn()) {
								var tt2 = event.czTaoniTarget;
								var dmg = 1;
								var curPh = _status && _status.currentPhase;
								var usedJs = Boolean(curPh && player.storage && player.storage.xlcj_cz_js_phase === curPh);
								if (usedJs) dmg += Math.min(2, event.czJiuCount);
								if (event.czHasZuojian) dmg += Math.min(2, event.czJiuCount);
								player.line(tt2, 'fire');
								if (game.xlcjVfx) game.xlcjVfx.czTaoni(player, tt2, dmg);
								tt2.damage(dmg, 'fire', player);
							}
							'step 6'
							if (event.czHuihaoDebuff) {
								var dt = event.czDoTaoni ? event.czTaoniTarget : target;
								if (dt && dt.isIn() && dt != player) {
									if (event.czHuihaoDebuff == 'hand') {
										dt.addTempSkill('xlcj_cz_ban_hand', 'phaseAfter');
										if (game.xlcjVfx) game.xlcjVfx.czSeal(dt, '封手');
										game.log(player, '发动【作笺·挥毫落纸】，令', dt, '本回合不能使用或打出手牌');
									} else {
										var skills = dt.getSkills(null, false, false).filter(function (sk) {
											var info = get.info(sk);
											return info && !info.charlotte && !info.forever;
										});
										if (skills.length && dt.tempBanSkill) {
											dt.tempBanSkill(skills, 'phaseAfter');
										}
										if (game.xlcjVfx) game.xlcjVfx.czSeal(dt, '缄口');
										game.log(player, '发动【作笺·挥毫落纸】，令', dt, '本回合所有技能失效');
									}
								}
							}
						},
						ai: {
							basic: {
								order: 7.5,
								useful: 5,
								value: 8,
							},
							result: {
								target: function (player, target) {
									if (target == player || get.attitude(player, target) > 0) return 2;
									return -2.5;
								},
							},
							tag: {
								damage: 1,
								fireDamage: 1,
								discard: 1,
								draw: 2,
							},
						},
					};
				}

				// ---- 幂等展平进 lib.*（扩展加载晚于核心注册循环，必须手动展平）----
				var importedPack = lib.imported && lib.imported.character && lib.imported.character.xingluochengjin;
				if (importedPack) {
					if (!lib.characterPack.xingluochengjin) lib.characterPack.xingluochengjin = importedPack.character || {};
					if (importedPack.skill) {
						for (var k in importedPack.skill) {
							if (lib.skill[k] === undefined) lib.skill[k] = importedPack.skill[k];
						}
					}
					if (importedPack.translate) {
						for (var tk in importedPack.translate) {
							if (tk === 'xingluochengjin') {
								if (lib.translate.xingluochengjin_character_config === undefined) lib.translate.xingluochengjin_character_config = importedPack.translate[tk];
							} else if (lib.translate[tk] === undefined) {
								lib.translate[tk] = importedPack.translate[tk];
							}
						}
					}
					if (importedPack.dynamicTranslate) {
						if (!lib.dynamicTranslate) lib.dynamicTranslate = {};
						for (var dk in importedPack.dynamicTranslate) {
							if (lib.dynamicTranslate[dk] === undefined) lib.dynamicTranslate[dk] = importedPack.dynamicTranslate[dk];
						}
					}
					if (importedPack.character) {
						for (var ck in importedPack.character) {
							if (lib.character[ck] === undefined) lib.character[ck] = importedPack.character[ck];
							if (!lib.character[ck][4]) lib.character[ck][4] = [];
							var skl = lib.character[ck][3] || [];
							for (var si = 0; si < skl.length; si++) {
								if (lib.skilllist && !lib.skilllist.contains(skl[si])) lib.skilllist.add(skl[si]);
							}
						}
					}
					if (importedPack.characterIntro) {
						if (!lib.characterIntro) lib.characterIntro = {};
						for (var ik in importedPack.characterIntro) {
							if (lib.characterIntro[ik] === undefined) lib.characterIntro[ik] = importedPack.characterIntro[ik];
						}
					}
				}

				// ---- 注册三连（lib.config.characters 为 Array，禁止 .has()）----
				if (!lib.config.all.characters.includes('xingluochengjin')) {
					lib.config.all.characters.push('xingluochengjin');
				}
				if (!lib.config.characters.includes('xingluochengjin')) {
					lib.config.characters.add('xingluochengjin');
				}

				if (game.xlcjUi) game.xlcjUi.startWatcher();
				if (window.console && console.log) console.log('[XLCJ] LOADED ' + BUILD);
				bzDiag('XLCJ-PACK LOADED: ' + BUILD + ' @ ' + new Date().toISOString());
			},
		};
	});
})();
