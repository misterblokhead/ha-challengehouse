import { $ as e, $t as t, A as n, At as r, B as i, Bt as a, C as o, Cn as s, Ct as c, D as l, Dt as u, E as d, Et as f, F as p, Ft as m, G as h, Gt as g, H as _, Ht as v, I as y, It as b, J as x, Jt as S, K as C, Kt as w, L as T, Lt as E, M as D, Mt as O, N as k, Nt as A, O as j, Ot as M, P as N, Pt as P, Q as ee, Qt as F, R as te, Rt as ne, S as re, Sn as ie, St as ae, T as I, Tt as L, U as oe, Ut as R, V as se, Vt as ce, W as le, Wt as ue, X as de, Xt as z, Y as fe, Yt as B, Z as pe, Zt as me, _ as he, _n as ge, _t as V, a as _e, an as H, at as ve, b as ye, bn as be, bt as U, c as xe, cn as Se, ct as Ce, d as we, dn as Te, dt as Ee, en as De, et as Oe, f as ke, fn as W, ft as Ae, g as je, gn as Me, gt as Ne, h as Pe, hn as Fe, ht as Ie, i as Le, in as G, it as Re, j as ze, jt as Be, k as Ve, kt as He, l as Ue, ln as K, lt as We, m as Ge, mn as q, mt as Ke, n as qe, nn as Je, nt as Ye, o as Xe, on as J, ot as Ze, p as Qe, pn as Y, pt as $e, q as et, qt as tt, rn as nt, rt, s as it, sn as X, st as at, t as ot, tn as Z, tt as st, u as ct, un as Q, ut as lt, v as ut, vn as $, vt as dt, w as ft, wn as pt, wt as mt, x as ht, xt as gt, y as _t, yn as vt, yt, z as bt, zt as xt } from "./shared-Bxg8Idik.js";
// src/lib/actions.svelte.js
var St = 5e3, Ct = Se({}), wt = Se({}), Tt = Se({
	on: !1,
	text: "",
	undo: null
}), Et = Se({
	entry: null,
	at: 0
}), Dt = Se({ n: 0 }), Ot, kt = 0, At = {};
function jt(e, t = null) {
	clearTimeout(Ot), Object.assign(Tt, {
		on: !0,
		text: e,
		undo: t
	}), Ot = setTimeout(() => Tt.on = !1, St);
}
function Mt(e, t = Date.now()) {
	for (let [n, r] of Object.entries(Ct)) C(r, e[r.person]?.feed ?? [], t) && delete Ct[n];
	Et.entry && d(Et, e, t) && (Et.entry = null);
}
var Nt = (e) => e.detail ?? (e.status === 403 ? "Not allowed" : e.status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant");
async function Pt(e, t, n) {
	let r;
	try {
		r = await s("POST", "settings", e);
	} catch (e) {
		return jt(Nt(e)), !1;
	}
	return r.from && r.from > n ? (jt(`Saved · from Monday ${Ce(r.from)}`), !0) : (Object.assign(Et, {
		entry: e,
		at: Date.now()
	}), Mt(t), jt("Saved · updates within 5 min"), !0);
}
async function Ft() {
	let e;
	try {
		e = await s("POST", "settings", { action: "cancel" });
	} catch (e) {
		return jt(Nt(e)), !1;
	}
	return jt(e.cancelled === !1 ? "Nothing to cancel · these goals are in force" : "Change cancelled"), !0;
}
async function It(e, t, n) {
	let r = `${e}/${t}`, i = Ct[r], a = ++kt, o = t.startsWith("manual:"), c = o && n === "remove" ? null : n === "remove";
	Ct[r] = {
		person: e,
		key: t,
		want: c,
		at: Date.now(),
		n: a
	}, n === "remove" && !o && jt("Removed", () => It(e, t, "restore"));
	try {
		await Oe(At, r, () => s("POST", "workouts", {
			person: e,
			key: t,
			action: n
		})), wt[r] = c;
	} catch (e) {
		Ct[r]?.n === a && (i ? Ct[r] = i : delete Ct[r]), jt(e.status === 403 ? "Not allowed" : e.status === 404 ? "Already gone" : "Couldn't reach Home Assistant");
	}
}
var Lt = (e) => e.detail ?? (e.status === 403 ? "Not allowed" : e.status === 404 ? "Already gone" : "Couldn't reach Home Assistant");
async function Rt(e, t) {
	try {
		return await ie(`feed?person=${encodeURIComponent(e)}&before=${t}`);
	} catch (e) {
		return jt(Lt(e)), null;
	}
}
async function zt(e) {
	try {
		await s("POST", "shoes", e);
	} catch (e) {
		return jt(Lt(e)), !1;
	}
	return Dt.n++, !0;
}
async function Bt(e, t, n, r = null, i = "") {
	try {
		await s("POST", "workouts", {
			action: "review",
			person: e,
			key: t,
			decision: n,
			...n === "type" && { type_match: r }
		});
	} catch (e) {
		return jt(Lt(e)), !1;
	}
	return Dt.n++, jt({
		plan: `Counts for ${i}`,
		run: "Kept as a run",
		type: `Changed to ${i}`
	}[n] ?? "Decision cleared"), !0;
}
async function Vt(e, t, n, r) {
	try {
		await s("POST", "workouts", {
			action: "retype",
			person: e,
			key: t,
			type_match: n
		});
	} catch (e) {
		return jt(Lt(e)), !1;
	}
	return Dt.n++, jt(`Changed to ${r}`), !0;
}
async function Ht(e, t, n) {
	try {
		await s("POST", "workouts", {
			action: "shoe",
			person: e,
			key: t,
			shoe_id: n
		});
	} catch (e) {
		return jt(Lt(e)), !1;
	}
	return Dt.n++, jt("Moved to the other shoe"), !0;
}
async function Ut(e, t = null) {
	let n;
	try {
		n = await s("POST", "workouts", e);
	} catch (e) {
		return { error: Lt(e) };
	}
	return Dt.n++, jt(i(n.plan, e.plan === !0, t)), {
		ok: !0,
		plan: n.plan ?? null
	};
}
async function Wt(e) {
	try {
		let t = await s("POST", "plans", e);
		return Dt.n++, t;
	} catch (e) {
		return { error: Lt(e) };
	}
}
// src/lib/ui/Connect.svelte
var Gt = g("<div class=\"url svelte-gy3e4s\"><input readonly=\"\" aria-label=\"Your address\" class=\"svelte-gy3e4s\"/> <button type=\"button\" class=\"btn press\" aria-label=\"Copy address\">Copy</button></div>"), Kt = g("<p class=\"caption svelte-gy3e4s\">Your token (a password: the phone sends it as the header Authorization: Bearer and the token)</p> <div class=\"url svelte-gy3e4s\"><input readonly=\"\" aria-label=\"Your token\" class=\"svelte-gy3e4s\"/> <button type=\"button\" class=\"btn press\" aria-label=\"Copy token\">Copy</button></div>", 1), qt = g("<p class=\"warn svelte-gy3e4s\">This address only works at home.</p>"), Jt = g("<p class=\"caption svelte-gy3e4s\"> </p> <div class=\"choice svelte-gy3e4s\"><button type=\"button\" class=\"btn press svelte-gy3e4s\">iPhone</button> <button type=\"button\" class=\"btn press svelte-gy3e4s\">Android</button></div>", 1), Yt = g("<li class=\"svelte-gy3e4s\"> </li>"), Xt = g("<ol class=\"svelte-gy3e4s\"></ol>"), Zt = g("<p class=\"caption svelte-gy3e4s\"> <b> </b> </p>"), Qt = g("<p> </p> <!> <!> <!> <!> <!>", 1), $t = g("<details class=\"card connect svelte-gy3e4s\"><summary class=\"svelte-gy3e4s\">Connect your phone <small class=\"svelte-gy3e4s\"> </small></summary> <div class=\"inner svelte-gy3e4s\"><!></div></details>"), en = g("<section class=\"card connect svelte-gy3e4s\" aria-label=\"Connect your phone\"><div class=\"inner svelte-gy3e4s\"><h2 class=\"svelte-gy3e4s\">Connect your phone</h2><!></div></section>");
function tn(e, t) {
	q(t, !0);
	let r = (e) => {
		var n = Qt(), r = H(n);
		let i;
		var o = J(r, !0), h = X(r, 2), g = (e) => {
			var n = Gt(), r = G(n);
			L(r), U(r, (e) => K(f, e), () => F(f));
			var i = X(r, 2);
			$(n), Z(() => M(r, t.info.url)), me("focus", r, (e) => e.currentTarget.select()), z("click", i, () => m(F(f), "address")), R(e, n);
		};
		a(h, (e) => {
			t.info.url && e(g);
		});
		var _ = X(h, 2), y = (e) => {
			var n = Kt(), r = X(H(n), 2), i = G(r);
			L(i), U(i, (e) => K(p, e), () => F(p));
			var a = X(i, 2);
			$(r), Z(() => M(i, t.info.token)), me("focus", i, (e) => e.currentTarget.select()), z("click", a, () => m(F(p), "token")), R(e, n);
		};
		a(_, (e) => {
			t.info.token && e(y);
		});
		var b = X(_, 2), x = (e) => {
			var t = qt();
			R(e, t);
		};
		a(b, (e) => {
			t.info.external || e(x);
		});
		var S = X(b, 2), C = (e) => {
			var t = Jt(), n = H(t), r = J(n, !0), i = X(n, 2), a = G(i), o = X(a, 2);
			$(i), Z(() => v(r, F(l).title)), z("click", a, () => K(s, "iphone")), z("click", o, () => K(s, "android")), R(e, t);
		}, w = (e) => {
			var t = Xt();
			E(t, 20, () => F(l).steps, (e) => e, (e, t) => {
				var n = Yt(), r = J(n, !0);
				Z(() => v(r, t)), R(e, n);
			}), $(t), R(e, t);
		};
		a(S, (e) => {
			F(c) ? e(w, -1) : e(C);
		});
		var T = X(S, 2), D = (e) => {
			var t = Zt(), n = G(t, !0), r = X(n), i = J(r, !0), a = X(r, 1, !0);
			$(t), Z(() => {
				v(n, F(d).before), v(i, F(d).code), v(a, F(d).after);
			}), R(e, t);
		};
		a(T, (e) => {
			F(d) && e(D);
		}), Z(() => {
			i = A(r, 1, "status svelte-gy3e4s", null, i, { ok: F(u).state === "connected" }), v(o, F(u).text);
		}), R(e, n);
	}, i = V(t, "person", 3, null), o = V(t, "collapsed", 3, !1), s = Q(null), c = W(() => t.info.phone ?? F(s)), l = W(() => ht(F(c), !!t.info.token)), u = W(() => ye(t.info, t.now, i())), d = W(() => n(t.info.opengym)), f = Q(void 0), p = Q(void 0);
	async function m(e, t) {
		e.focus(), e.setSelectionRange(0, e.value.length);
		let n = !1;
		try {
			await navigator.clipboard.writeText(e.value), n = !0;
		} catch {
			try {
				n = document.execCommand("copy");
			} catch {}
		}
		jt(n ? "Copied" : `Select and copy the ${t}`);
	}
	var h = ue(), g = H(h), _ = (e) => {
		var t = $t(), n = G(t), i = X(G(n)), a = J(i, !0);
		$(n);
		var o = X(n, 2), s = G(o);
		r(s), $(o), $(t), Z(() => v(a, F(u).state === "connected" ? "Connected" : "Waiting")), R(e, t);
	}, y = (e) => {
		var t = en(), n = G(t), i = X(G(n));
		r(i), $(n), $(t), R(e, t);
	};
	a(g, (e) => {
		o() ? e(_) : e(y, -1);
	}), R(e, h), Y();
}
B(["click"]);
// src/lib/ui/Badges.svelte
var nn = g("<li class=\"new svelte-m8wnum\"><span class=\"medal svelte-m8wnum\" aria-hidden=\"true\"> </span> <span class=\"t svelte-m8wnum\"> </span> <span class=\"s svelte-m8wnum\"> </span></li>"), rn = g("<ul class=\"svelte-m8wnum\"></ul>"), an = g("<li class=\"locked svelte-m8wnum\"><span class=\"medal svelte-m8wnum\" aria-hidden=\"true\"> </span> <span class=\"t svelte-m8wnum\"> </span> <span class=\"s svelte-m8wnum\"> </span> <span class=\"prog svelte-m8wnum\" aria-hidden=\"true\"><i class=\"svelte-m8wnum\"></i></span></li>"), on = g("<p class=\"caption svelte-m8wnum\">No badges yet.</p>"), sn = g("<div class=\"card badges svelte-m8wnum\"><!> <!> <!></div>");
function cn(e, t) {
	q(t, !0);
	let n = {
		run: "🏃",
		"run-fast": "🏃",
		"map-marker-distance": "📍",
		ruler: "📏",
		"calendar-check": "📅",
		dumbbell: "🏋️",
		"weight-lifter": "🏋️",
		trophy: "🏆",
		"trophy-award": "🏆",
		target: "🎯",
		fire: "🔥",
		"star-circle": "⭐",
		beach: "🏖️",
		"weather-sunset-up": "🌅",
		"weather-night": "🌙",
		"account-multiple": "👥",
		medal: "🏅",
		yoga: "🧘",
		"shoe-print": "👟"
	}, r = (e) => n[String(e.icon).replace(/^mdi:/, "")] ?? "🏅", i = (e) => e.toLocaleString(void 0, { maximumFractionDigits: 1 });
	var o = sn(), s = G(o), c = (e) => {
		var n = rn();
		E(n, 21, () => t.badges.recent, (e) => e.id, (e, t) => {
			var n = nn(), i = G(n), a = J(i, !0), o = X(i, 2), s = J(o, !0), c = X(o, 2), l = J(c, !0);
			$(n), Z((e, n) => {
				v(a, e), v(s, F(t).title), v(l, n);
			}, [() => r(F(t)), () => Ce(F(t).unlocked_at)]), R(e, n);
		}), $(n), R(e, n);
	};
	a(s, (e) => {
		t.badges.recent.length && e(c);
	});
	var l = X(s, 2), u = (e) => {
		var n = rn();
		E(n, 21, () => t.badges.next, (e) => e.id, (e, t) => {
			var n = an(), a = G(n), o = J(a, !0), s = X(a, 2), c = J(s, !0), l = X(s, 2), u = J(l), d = X(l, 2), f = G(d);
			let p;
			$(d), $(n), Z((e, n, r, i) => {
				v(o, e), v(c, F(t).title), v(u, `${n ?? ""} of ${r ?? ""}`), p = O(f, "", p, { width: i });
			}, [
				() => r(F(t)),
				() => i(F(t).current),
				() => i(F(t).target),
				() => `${Math.min(1, F(t).current / F(t).target) * 100}%`
			]), R(e, n);
		}), $(n), R(e, n);
	};
	a(l, (e) => {
		t.badges.next.length && e(u);
	});
	var d = X(l, 2), f = (e) => {
		var t = on();
		R(e, t);
	};
	a(d, (e) => {
		!t.badges.recent.length && !t.badges.next.length && e(f);
	}), $(o), R(e, o), Y();
}
// src/lib/ui/FeedRow.svelte
var ln = g("<span class=\"mini svelte-69s4be\"> </span>"), un = g("<span> </span>"), dn = g("<span class=\"mini svelte-69s4be\">Together</span>"), fn = g("<span role=\"img\" aria-label=\"Holds a record\">🏆</span>"), pn = g("<span class=\"spin svelte-69s4be\" role=\"img\" aria-label=\"Saving\"></span>"), mn = g("<span aria-hidden=\"true\"> </span> <span class=\"main svelte-69s4be\"><span class=\"t1 svelte-69s4be\"> <!> <!> <!> <!></span> <span class=\"t2 svelte-69s4be\"> </span></span> <span class=\"right svelte-69s4be\"><!> </span>", 1), hn = g("<button type=\"button\" class=\"head svelte-69s4be\"><!></button>"), gn = g("<div class=\"head svelte-69s4be\"><!></div>"), _n = g("<li><!></li>");
function vn(e, t) {
	q(t, !0);
	let n = (e) => {
		var n = mn(), s = H(n), c = J(s, !0), l = X(s, 2), u = G(l), d = G(u), f = X(d), p = (e) => {
			var t = ln(), n = J(t, !0);
			Z(() => v(n, F(o).plan)), R(e, t);
		};
		a(f, (e) => {
			F(o).plan && e(p);
		});
		var m = X(f, 2), h = (e) => {
			var t = un();
			let n;
			var r = J(t, !0);
			Z(() => {
				n = A(t, 1, "mini svelte-69s4be", null, n, { warn: F(o).chip.tone === "warn" }), v(r, F(o).chip.text);
			}), R(e, t);
		};
		a(m, (e) => {
			F(o).chip && e(h);
		});
		var g = X(m, 2), _ = (e) => {
			var t = dn();
			R(e, t);
		};
		a(g, (e) => {
			t.item.joint && e(_);
		});
		var y = X(g, 2), b = (e) => {
			var t = fn();
			R(e, t);
		};
		a(y, (e) => {
			t.record && e(b);
		}), $(u);
		var x = X(u, 2), S = J(x);
		$(l);
		var C = X(l, 2), w = G(C), T = (e) => {
			var t = pn();
			R(e, t);
		};
		a(w, (e) => {
			F(i) && e(T);
		});
		var E = X(w);
		$(C), Z(() => {
			A(s, 1, `ic ${t.item.kind ?? ""}`, "svelte-69s4be"), v(c, r[t.item.kind] ?? "💪"), v(d, `${F(o).title ?? ""} `), v(S, `${F(o).when ?? ""} · ${F(o).duration ?? ""}`), v(E, ` ${(F(o).removable === "restore" ? "Removed" : F(o).label ?? (F(o).xp && `${F(o).xp} XP`)) ?? ""}`);
		}), R(e, n);
	}, r = {
		run: "🏃",
		walk: "🚶",
		gym: "🏋️",
		home: "🧘",
		active_day: "👟"
	}, i = W(() => Ct[`${t.person}/${t.item.key}`]), o = W(() => ft(F(i) && F(i).want !== null ? {
		...t.item,
		excluded: F(i).want
	} : t.item)), s = W(() => F(i)?.want === null), c = W(() => t.item.kind !== "active_day");
	var l = _n();
	let u;
	var d = G(l), f = (e) => {
		var r = hn(), i = G(r);
		n(i), $(r), z("click", r, () => t.onopen(t.item)), R(e, r);
	}, p = (e) => {
		var t = gn(), r = G(t);
		n(r), $(t), R(e, t);
	};
	a(d, (e) => {
		F(c) ? e(f) : e(p, -1);
	}), $(l), Z(() => u = A(l, 1, "svelte-69s4be", null, u, {
		dim: F(o).removable === "restore" || F(s),
		grey: !!F(o).label
	})), R(e, l), Y();
}
B(["click"]);
// src/lib/ui/Feed.svelte
var yn = g("<ul class=\"card svelte-n1344i\"></ul>"), bn = g("<p class=\"caption empty svelte-n1344i\">No workouts in the last 90 days.</p>"), xn = g("<button type=\"button\" class=\"btn older svelte-n1344i\">Load older</button>"), Sn = g("<!> <!>", 1);
function Cn(e, t) {
	q(t, !0);
	let n = Q(Se([])), r = Q(!0), i = Q(!1), o = null, s = W(() => _(t.items, le(F(n), t.person, wt)));
	async function c() {
		K(i, !0);
		let e = o ?? F(s).at(-1)?.start.slice(0, 10) ?? oe(y(), 88), a = await Rt(t.person, e);
		K(i, !1), a && (K(n, _(F(n), a.items), !0), o = oe(e, 90), K(r, a.more, !0));
	}
	var l = Sn(), u = H(l), d = (e) => {
		var n = yn();
		E(n, 21, () => F(s), (e) => e.key, (e, n) => {
			{
				let r = W(() => t.records?.has(F(n).key));
				vn(e, {
					get person() {
						return t.person;
					},
					get item() {
						return F(n);
					},
					get record() {
						return F(r);
					},
					get onopen() {
						return t.onopen;
					}
				});
			}
		}), $(n), R(e, n);
	}, f = (e) => {
		var t = bn();
		R(e, t);
	};
	a(u, (e) => {
		F(s).length ? e(d) : e(f, -1);
	});
	var p = X(u, 2), m = (e) => {
		var t = xn();
		Z(() => t.disabled = F(i)), z("click", t, c), R(e, t);
	};
	a(p, (e) => {
		F(r) && e(m);
	}), R(e, l), Y();
}
B(["click"]);
// src/lib/gesture.js
var wn = (e, t = .998) => e / 1e3 * t / (1 - t), Tn = (e, t, n) => e + wn(t) > n / 2;
function En(e) {
	let t = e[0], n = e[e.length - 1];
	return t && n && n.t > t.t ? (n.x - t.x) / (n.t - t.t) * 1e3 : 0;
}
var Dn = (e, t, n = .55) => e * t * n / (t + n * Math.abs(e)), On = g("<h2 class=\"svelte-9pi54v\"> </h2> <button type=\"button\" class=\"close press svelte-9pi54v\" aria-label=\"Close\">✕</button>", 1), kn = g("<div class=\"grab drag svelte-9pi54v\"><!></div>"), An = g("<div class=\"grab svelte-9pi54v\"><!></div>"), jn = g("<dialog><!> <div class=\"body svelte-9pi54v\"><!></div></dialog>");
function Mn(e, t) {
	let n = tt();
	q(t, !0);
	let r = (e) => {
		var r = On(), i = H(r), a = J(i, !0), o = X(i, 2);
		Z(() => {
			f(i, "id", `${n}-t`), v(a, t.title);
		}), z("click", o, () => c.close()), R(e, r);
	}, i = V(t, "drag", 3, !1), o = V(t, "wide", 3, !1), s = V(t, "onclose", 3, null), c, l, u = Q(0), d = null, p = Q(!1), m = !1, h = !1;
	function g() {
		return c.open ? null : (m = document.documentElement.style.overflow !== "hidden", m && (document.documentElement.style.overflow = "hidden"), c.showModal(), l);
	}
	function _() {
		c.close();
	}
	function y() {
		m && (document.documentElement.style.overflow = ""), m = !1, K(u, 0), s()?.();
	}
	function x(e) {
		e.button > 0 || e.target.closest("button") || (e.currentTarget.setPointerCapture(e.pointerId), d = {
			start: e.clientY,
			samples: [{
				t: e.timeStamp,
				x: e.clientY
			}]
		}, K(p, !0));
	}
	function S(e) {
		d && (K(u, Math.max(0, e.clientY - d.start), !0), d.samples.push({
			t: e.timeStamp,
			x: e.clientY
		}), d.samples.length > 8 && d.samples.shift());
	}
	function C(e) {
		if (!d) return;
		let t = e.type === "pointercancel" ? [] : [{
			t: e.timeStamp,
			x: e.clientY
		}], n = En([...d.samples, ...t].filter((t) => e.timeStamp - t.t <= 100));
		d = null, K(p, !1), Tn(F(u), n, c.offsetHeight) ? c.close() : K(u, 0);
	}
	var w = {
		show: g,
		close: _
	}, T = jn();
	let E, D;
	var k = G(T), j = (e) => {
		var t = kn(), n = G(t);
		r(n), $(t), z("pointerdown", t, x), z("pointermove", t, S), z("pointerup", t, C), me("pointercancel", t, C), R(e, t);
	}, M = (e) => {
		var t = An(), n = G(t);
		r(n), $(t), R(e, t);
	};
	a(k, (e) => {
		i() ? e(j) : e(M, -1);
	});
	var N = X(k, 2), P = G(N);
	return b(P, () => t.children), $(N), U(N, (e) => l = e, () => l), $(T), U(T, (e) => c = e, () => c), Z(() => {
		f(T, "aria-labelledby", `${n}-t`), E = A(T, 1, "svelte-9pi54v", null, E, {
			wide: o(),
			dragging: F(p)
		}), D = O(T, "", D, { transform: F(u) ? `translateY(${F(u)}px)` : null });
	}), z("pointerdown", T, (e) => h = e.target === c), z("click", T, (e) => e.target === c && h && c.close()), me("close", T, y), z("keydown", T, (e) => e.key === "Escape" && e.stopPropagation()), R(e, T), Y(w);
}
B([
	"click",
	"pointerdown",
	"keydown",
	"pointermove",
	"pointerup"
]);
// src/lib/ui/LogDialog.svelte
var Nn = g("<label><input class=\"sr svelte-1k8w8gg\" type=\"radio\"/> </label>"), Pn = g("<label class=\"col svelte-1k8w8gg\"> <input class=\"field svelte-1k8w8gg\" type=\"number\" inputmode=\"decimal\" min=\"0.1\" max=\"1000\" step=\"0.01\"/></label>"), Fn = g("<label class=\"line toggle svelte-1k8w8gg\"> <input type=\"checkbox\" class=\"svelte-1k8w8gg\"/></label>"), In = g("<p class=\"error svelte-1k8w8gg\" role=\"alert\"> </p>"), Ln = g("<form class=\"svelte-1k8w8gg\"><div class=\"seg svelte-1k8w8gg\" role=\"radiogroup\" aria-label=\"Kind\"></div> <div class=\"row svelte-1k8w8gg\"><label class=\"col svelte-1k8w8gg\">When <input class=\"field svelte-1k8w8gg\" type=\"date\" required=\"\"/></label> <label class=\"col svelte-1k8w8gg\">Start time <input class=\"field svelte-1k8w8gg\" type=\"time\" required=\"\"/></label></div> <div class=\"row svelte-1k8w8gg\"><label class=\"col svelte-1k8w8gg\">Minutes <input class=\"field svelte-1k8w8gg\" type=\"number\" inputmode=\"numeric\" min=\"1\" max=\"600\" step=\"1\"/></label> <!></div> <label class=\"line toggle svelte-1k8w8gg\">Indoors <input type=\"checkbox\" class=\"svelte-1k8w8gg\"/></label> <!> <!> <button type=\"submit\" class=\"btn primary\">Log it</button></form>");
function Rn(e, t) {
	let n = tt();
	q(t, !0);
	let r = [
		["run", "Run"],
		["walk", "Walk"],
		["gym", "Gym"],
		["home", "Home"]
	], i = W(() => bt(t.plan)), o = W(() => te(t.plan)), s, c = Q("run"), l = Q(""), d = Q(""), p = Q(null), m = Q(null), h = Q(!1), g = Q(!0), _ = W(() => F(c) === "run" && !!F(i) && F(g) && F(o) != null), b = Q(""), x = Q(null), S = Q(!1);
	function C() {
		let e = /* @__PURE__ */ new Date();
		K(b, K(l, y(e), !0), !0), K(d, e.toTimeString().slice(0, 5), !0), K(c, "run"), K(p, K(m, null), !0), K(h, !1), K(g, !0), K(x, null), s.show();
	}
	function w(e) {
		K(c, e, !0), K(h, e === "gym" || e === "home", !0);
	}
	async function O(e) {
		e.preventDefault(), K(S, !0);
		let n = F(c) === "run" && F(i) ? F(g) : null, r = await Ut(T(t.person, {
			kind: F(c),
			date: F(l),
			time: F(d),
			minutes: F(p),
			km: F(m),
			indoor: F(h),
			plan: n
		}), n ? F(i) : null);
		K(S, !1), r.error ? K(x, r.error, !0) : s.close();
	}
	var k = { open: C };
	return U(Mn(e, {
		title: "Log a workout",
		children: (e, t) => {
			var s = Ln(), y = G(s);
			E(y, 21, () => r, ([e, t]) => e, (e, t) => {
				var r = W(() => be(F(t), 2));
				let i = () => F(r)[0], a = () => F(r)[1];
				var o = Nn();
				let s;
				var l = G(o);
				L(l);
				var d = X(l, 1, !0);
				$(o), Z(() => {
					s = A(o, 1, "svelte-1k8w8gg", null, s, { on: F(c) === i() }), f(l, "name", `${n}-kind`), M(l, i()), u(l, F(c) === i()), v(d, a());
				}), z("change", l, () => w(i())), R(e, o);
			}), $(y);
			var C = X(y, 2), T = G(C), k = X(G(T));
			L(k), $(T);
			var j = X(T, 2), N = X(G(j));
			L(N), $(j), $(C);
			var P = X(C, 2), ee = G(P), te = X(G(ee));
			L(te), $(ee);
			var ne = X(ee, 2), re = (e) => {
				var t = Pn(), n = G(t), r = X(n);
				L(r), $(t), Z((e) => {
					v(n, `Km${e ?? ""} `), f(r, "placeholder", F(_) ? "" : "optional"), r.required = F(_);
				}, [() => F(_) ? ` (planned ${D(F(o))})` : ""]), mt(r, () => F(m), (e) => K(m, e)), R(e, t);
			};
			a(ne, (e) => {
				(F(c) === "run" || F(c) === "walk") && e(re);
			}), $(P);
			var ie = X(P, 2), I = X(G(ie));
			L(I), $(ie);
			var oe = X(ie, 2), se = (e) => {
				var t = Fn(), n = G(t), r = X(n);
				L(r), $(t), Z(() => v(n, `Counts for ${F(i) ?? ""} `)), ae(r, () => F(g), (e) => K(g, e)), R(e, t);
			};
			a(oe, (e) => {
				F(c) === "run" && F(i) && e(se);
			});
			var ce = X(oe, 2), le = (e) => {
				var t = In(), n = J(t, !0);
				Z(() => v(n, F(x))), R(e, t);
			};
			a(ce, (e) => {
				F(x) && e(le);
			});
			var ue = X(ce, 2);
			$(s), Z(() => {
				f(k, "max", F(b)), ue.disabled = F(S) || !F(p) || !F(l) || !F(d) || F(_) && !(F(m) > 0);
			}), me("submit", s, O), mt(k, () => F(l), (e) => K(l, e)), mt(N, () => F(d), (e) => K(d, e)), mt(te, () => F(p), (e) => K(p, e)), ae(I, () => F(h), (e) => K(h, e)), R(e, s);
		},
		$$slots: { default: !0 }
	}), (e) => s = e, () => s), Y(k);
}
B(["change"]);
// src/lib/ui/PlanBar.svelte
var zn = g("<p class=\"caption name svelte-1y5m0aq\"> <!></p>"), Bn = g("<span> </span>"), Vn = g("<i class=\"svelte-1y5m0aq\"></i>"), Hn = g("<div class=\"segs svelte-1y5m0aq\" role=\"img\"></div> <div class=\"legend caption svelte-1y5m0aq\"><span><i class=\"dot svelte-1y5m0aq\"></i> run · <i class=\"dot svelte-1y5m0aq\"></i> walk</span> <span> </span></div>", 1), Un = g("<span class=\"review svelte-1y5m0aq\"> </span>"), Wn = g("<p class=\"caption prog svelte-1y5m0aq\"> <!></p>"), Gn = g("<button type=\"button\" class=\"btn change press svelte-1y5m0aq\">Change plan</button>"), Kn = g("<div class=\"card plan svelte-1y5m0aq\"><!> <div class=\"top svelte-1y5m0aq\"><span class=\"big\"> </span> <!></div> <!> <!> <!></div>");
function qn(e, t) {
	q(t, !0);
	let n = V(t, "canEdit", 3, !1), r = W(() => t.plan.week != null), i = W(() => t.plan.target?.type === "distance" ? [] : et(t.plan)), o = W(() => x(t.plan)), s = W(() => de(t.plan));
	var c = Kn(), l = G(c), u = (e) => {
		var n = zn(), r = G(n, !0), i = X(r), o = (e) => {
			var n = S();
			Z(() => v(n, `· Round ${t.plan.round ?? ""}`)), R(e, n);
		};
		a(i, (e) => {
			t.plan.loop && e(o);
		}), $(n), Z(() => v(r, t.plan.name)), R(e, n);
	};
	a(l, (e) => {
		t.plan.name && e(u);
	});
	var d = X(l, 2), p = G(d), m = J(p, !0), h = X(p, 2), g = (e) => {
		var n = Bn();
		let r;
		var i = J(n, !0);
		Z(() => {
			r = A(n, 1, "tag svelte-1y5m0aq", null, r, { due: t.plan.due_today }), v(i, t.plan.due_today ? "Due today" : "Rest day");
		}), R(e, n);
	};
	a(h, (e) => {
		F(r) && e(g);
	}), $(d);
	var _ = X(d, 2), y = (e) => {
		var t = Hn(), n = H(t);
		E(n, 21, () => F(i), ne, (e, t) => {
			var n = Vn();
			let r;
			Z(() => r = O(n, "", r, {
				"flex-grow": F(t).frac,
				background: `var(--${F(t).kind === "run" ? "run" : "fill"})`
			})), R(e, n);
		}), $(n);
		var r = X(n, 2), a = G(r), s = G(a);
		O(s, "", {}, { background: "var(--run)" });
		var c = X(s, 2);
		O(c, "", {}, { background: "var(--fill)" }), ge(), $(a);
		var l = X(a, 2), u = J(l);
		$(r), Z(() => {
			f(n, "aria-label", `Run and walk intervals, ${F(o) ?? ""} minutes in total`), v(u, `${F(o) ?? ""} min`);
		}), R(e, t);
	};
	a(_, (e) => {
		F(i).length && e(y);
	});
	var b = X(_, 2), C = (e) => {
		var n = Wn(), r = G(n, !0), i = X(r), o = (e) => {
			var n = Un(), r = J(n);
			Z(() => v(r, `${F(s) ? " · " : ""}${t.plan.review_pending ?? ""} ${t.plan.review_pending === 1 ? "run" : "runs"} to review`)), R(e, n);
		};
		a(i, (e) => {
			t.plan.review_pending && e(o);
		}), $(n), Z(() => v(r, F(s))), R(e, n);
	};
	a(b, (e) => {
		(F(s) || t.plan.review_pending) && e(C);
	});
	var w = X(b, 2), T = (e) => {
		var n = Gn();
		z("click", n, function(...e) {
			t.onchange?.apply(this, e);
		}), R(e, n);
	};
	a(w, (e) => {
		n() && e(T);
	}), $(c), Z(() => v(m, t.plan.state)), R(e, c), Y();
}
B(["click"]);
// src/lib/ui/PlanSession.svelte
var Jn = g("<label class=\"line svelte-dinfsf\"><span class=\"lbl svelte-dinfsf\"> </span> <input class=\"field num svelte-dinfsf\" type=\"number\" inputmode=\"decimal\" min=\"0\" max=\"180\" step=\"0.5\"/> min</label>"), Yn = g("<button type=\"button\" class=\"del press svelte-dinfsf\">×</button>"), Xn = g("<div class=\"line iv svelte-dinfsf\" role=\"group\"><select class=\"field svelte-dinfsf\"><option>Run</option><option>Walk</option></select> <input class=\"field num svelte-dinfsf\" type=\"number\" inputmode=\"numeric\" min=\"0\" max=\"180\"/> <span aria-hidden=\"true\">:</span> <input class=\"field num svelte-dinfsf\" type=\"number\" inputmode=\"numeric\" min=\"0\" max=\"59\"/> <button type=\"button\" class=\"del press svelte-dinfsf\">×</button></div>"), Zn = g("<div class=\"line svelte-dinfsf\" role=\"group\" aria-label=\"Times through the intervals\"><span class=\"lbl svelte-dinfsf\" aria-hidden=\"true\">Times</span> <button type=\"button\" class=\"pm press\" aria-label=\"Fewer times\">−</button> <output aria-live=\"polite\" class=\"svelte-dinfsf\"> </output> <button type=\"button\" class=\"pm press\" aria-label=\"More times\">+</button></div>"), Qn = g("<!> <button type=\"button\" class=\"btn press svelte-dinfsf\">Add interval</button> <!>", 1), $n = g("<label><input class=\"sr svelte-dinfsf\" type=\"radio\"/> </label>"), er = g("<label class=\"line svelte-dinfsf\"><span class=\"lbl svelte-dinfsf\">Distance</span> <input class=\"field num svelte-dinfsf\" type=\"number\" inputmode=\"decimal\" min=\"0.1\" max=\"100\" step=\"0.1\"/> km</label>"), tr = g("<i class=\"svelte-dinfsf\"></i>"), nr = g("<div class=\"segs svelte-dinfsf\" role=\"img\" aria-label=\"Run and walk intervals\"></div>"), rr = g("<fieldset class=\"session svelte-dinfsf\"><legend class=\"svelte-dinfsf\"> </legend> <!> <!> <!> <!> <div class=\"seg svelte-dinfsf\" role=\"radiogroup\" aria-label=\"Done when\"></div> <p class=\"caption svelte-dinfsf\"> </p> <!> <label class=\"line note svelte-dinfsf\"><span class=\"lbl svelte-dinfsf\">Note</span> <input class=\"field svelte-dinfsf\" type=\"text\" maxlength=\"80\" placeholder=\"Easy pace\"/></label> <div class=\"preview svelte-dinfsf\" aria-live=\"polite\"><!> <p class=\"caption svelte-dinfsf\"> <!></p></div></fieldset>");
function ir(e, t) {
	let n = tt();
	q(t, !0);
	let i = [], o = (e, t = vt, n = vt) => {
		var r = Jn(), i = G(r), a = J(i, !0), o = X(i, 2);
		L(o), ge(), $(r), Z(() => {
			v(a, n()), M(o, s()[t()] / 60);
		}), z("change", o, (e) => s(s()[t()] = h(e.currentTarget.valueAsNumber * 60), !0)), R(e, r);
	}, s = V(t, "session", 15), l = V(t, "ondelete", 3, null), u = [
		{
			type: "duration",
			label: "Time",
			hint: "Done at 80% of the planned time."
		},
		{
			type: "distance",
			label: "Distance",
			hint: "Done at 90% of the distance."
		},
		{
			type: "none",
			label: "Any run",
			hint: "Any run counts."
		}
	], d = W(() => s().target.type === "distance"), p = W(() => rt(Fe(s()))), m = W(() => F(d) ? [] : et(F(p))), h = (e) => Math.max(0, Math.round(e)) || 0, g = (e, t, n) => e[1] = h(t) * 60 + h(n);
	var _ = rr(), y = G(_), b = J(y, !0), C = X(y, 2), w = (e) => {
		var n = Yn();
		Z(() => f(n, "aria-label", `Delete ${t.label ?? ""}`)), z("click", n, function(...e) {
			l()?.apply(this, e);
		}), R(e, n);
	};
	a(C, (e) => {
		l() && e(w);
	});
	var T = X(C, 2);
	o(T, () => "warmup_s", () => "Warm-up walk");
	var D = X(T, 2), k = (e) => {
		var t = Qn(), n = H(t);
		E(n, 17, () => s().intervals, ne, (e, t, n) => {
			var i = Xn();
			f(i, "aria-label", `Interval ${n + 1}`);
			var a = G(i);
			f(a, "aria-label", `Interval ${n + 1} kind`);
			var o = G(a);
			o.value = o.__value = "run";
			var c = X(o);
			c.value = c.__value = "walk", $(a), r(a);
			var l = X(a, 2);
			L(l), f(l, "aria-label", `Interval ${n + 1} minutes`);
			var u = X(l, 4);
			L(u), f(u, "aria-label", `Interval ${n + 1} seconds`);
			var d = X(u, 2);
			f(d, "aria-label", `Delete interval ${n + 1}`), $(i), Z((e) => {
				M(l, e), M(u, F(t)[1] % 60);
			}, [() => Math.floor(F(t)[1] / 60)]), He(a, () => F(t)[0], (e) => F(t)[0] = e), z("change", l, (e) => g(F(t), e.currentTarget.valueAsNumber, F(t)[1] % 60)), z("change", u, (e) => g(F(t), Math.floor(F(t)[1] / 60), e.currentTarget.valueAsNumber)), z("click", d, () => s().intervals.splice(n, 1)), R(e, i);
		});
		var i = X(n, 2), o = X(i, 2), c = (e) => {
			var t = Zn(), n = X(G(t), 2), r = X(n, 2), i = J(r, !0), a = X(r, 2);
			$(t), Z(() => {
				n.disabled = s().times <= 1, v(i, s().times), a.disabled = s().times >= 50;
			}), z("click", n, () => s(s().times--, !0)), z("click", a, () => s(s().times++, !0)), R(e, t);
		};
		a(o, (e) => {
			s().intervals.length && e(c);
		}), Z(() => i.disabled = s().intervals.length >= 30), z("click", i, () => s().intervals.push([s().intervals.at(-1)?.[0] === "run" ? "walk" : "run", 60])), R(e, t);
	};
	a(D, (e) => {
		F(d) || e(k);
	});
	var j = X(D, 2);
	o(j, () => "cooldown_s", () => "Cool-down walk");
	var N = X(j, 2);
	E(N, 21, () => u, (e) => e.type, (e, t) => {
		var r = $n();
		let a;
		var o = G(r);
		L(o);
		var l, u = X(o, 1, !0);
		$(r), Z(() => {
			a = A(r, 1, "svelte-dinfsf", null, a, { on: s().target.type === F(t).type }), f(o, "name", `${n}-done`), l !== (l = F(t).type) && (o.value = (o.__value = l) ?? ""), v(u, F(t).label);
		}), c(i, [], o, () => (F(t).type, s().target.type), (e) => s(s().target.type = e, !0)), R(e, r);
	}), $(N);
	var P = X(N, 2), ee = J(P, !0), te = X(P, 2), re = (e) => {
		var t = er(), n = X(G(t), 2);
		L(n), ge(), $(t), Z(() => M(n, s().target.km)), z("change", n, (e) => s(s().target.km = Math.round(e.currentTarget.valueAsNumber * 10) / 10 || 0, !0)), R(e, t);
	};
	a(te, (e) => {
		F(d) && e(re);
	});
	var ie = X(te, 2), ae = X(G(ie), 2);
	L(ae), $(ie);
	var I = X(ie, 2), oe = G(I), se = (e) => {
		var t = nr();
		E(t, 21, () => F(m), ne, (e, t) => {
			var n = tr();
			let r;
			Z(() => r = O(n, "", r, {
				"flex-grow": F(t).frac,
				background: `var(--${F(t).kind === "run" ? "run" : "fill"})`
			})), R(e, n);
		}), $(t), R(e, t);
	};
	a(oe, (e) => {
		F(m).length && e(se);
	});
	var ce = X(oe, 2), le = G(ce, !0), ue = X(le), fe = (e) => {
		var t = S();
		Z((e) => v(t, `· ${e ?? ""} min`), [() => x(F(p))]), R(e, t);
	};
	a(ue, (e) => {
		F(d) || e(fe);
	}), $(ce), $(I), $(_), Z((e, n) => {
		v(b, t.label), v(ee, e), v(le, n);
	}, [() => u.find((e) => e.type === s().target.type).hint, () => de(F(p)) || "No run yet"]), mt(ae, () => s().note, (e) => s(s().note = e, !0)), R(e, _), Y();
}
B(["change", "click"]);
// src/lib/ui/PlanBuilder.svelte
var ar = g("<!> <div class=\"acts svelte-1axo6sg\"><button type=\"button\" class=\"btn press\">Add session</button> <button type=\"button\" class=\"btn press\">Duplicate week</button> <button type=\"button\" class=\"btn danger press\">Delete week</button></div>", 1), or = g("<section class=\"card week svelte-1axo6sg\"><h3 class=\"svelte-1axo6sg\"><button type=\"button\" class=\"wk svelte-1axo6sg\"> <span class=\"caption\"> </span><span class=\"chev svelte-1axo6sg\" aria-hidden=\"true\"> </span></button></h3> <!></section>"), sr = g("<p class=\"error svelte-1axo6sg\" role=\"alert\"> </p>"), cr = g("<div class=\"builder svelte-1axo6sg\"><button type=\"button\" class=\"back-link press\"><span aria-hidden=\"true\">‹</span> Back</button> <h2 class=\"heading svelte-1axo6sg\"> </h2> <div class=\"card head svelte-1axo6sg\"><label class=\"line svelte-1axo6sg\"><span class=\"lbl svelte-1axo6sg\">Name</span> <input class=\"field svelte-1axo6sg\" type=\"text\" maxlength=\"40\" placeholder=\"My easy week\"/></label> <label class=\"line toggle svelte-1axo6sg\"><span class=\"lbl svelte-1axo6sg\">Repeat when done<small class=\"caption\">Starts again at week 1, never graduates</small></span> <input type=\"checkbox\" class=\"svelte-1axo6sg\"/></label></div> <!> <button type=\"button\" class=\"btn press\">Add week</button> <!> <button type=\"button\" class=\"btn primary press\">Save</button></div>");
function lr(e, t) {
	let n = tt();
	q(t, !0);
	let r = V(t, "from", 3, null), i = () => Ye({
		warmup_s: 300,
		cooldown_s: 300,
		intervals: [["run", 60], ["walk", 90]],
		target: { type: "duration" }
	}), s = (e) => o(e.weeks).map((e) => ({ sessions: e.sessions.map(Ye) })), c = (e) => t.mode === "copy" ? `${e.name.slice(0, 33)} (copy)` : e.name, l = (e) => e ? {
		name: c(e),
		loop: !!e.loop,
		weeks: s(e)
	} : {
		name: "",
		loop: !1,
		weeks: [{ sessions: [i()] }]
	}, u = Se(De(() => l(r()))), d = Q(0), p = Q(!1), m = Q(null), h;
	Ne(() => h.focus());
	let g = (e) => `${e} ${e === 1 ? "run" : "runs"}`;
	function _(e, t) {
		u.weeks.splice(e, 0, t), K(d, e, !0);
	}
	async function y() {
		K(p, !0);
		let e = Fe(u), n = {
			name: e.name.trim(),
			loop: e.loop,
			weeks: e.weeks.map((e) => ({ sessions: e.sessions.map(st) }))
		}, i = await Wt({
			op: "save",
			...t.mode === "edit" && { id: r().id },
			plan: n
		});
		K(p, !1), K(m, i.error ?? null, !0);
		let a = /^weeks\.(\d+)/.exec(F(m) ?? "");
		a && K(d, a[1] - 1), F(m) || (jt(`Saved ${n.name}`), t.onback());
	}
	var b = cr(), x = G(b);
	U(x, (e) => h = e, () => h);
	var S = X(x, 2), C = J(S, !0), w = X(S, 2), T = G(w), D = X(G(T), 2);
	L(D), $(T);
	var O = X(T, 2), k = X(G(O), 2);
	L(k), $(O), $(w);
	var A = X(w, 2);
	E(A, 18, () => u.weeks, (e) => e, (e, t, r) => {
		var o = or(), s = G(o), c = G(s), l = G(c), p = X(l), m = J(p), h = X(p), y = J(h, !0);
		$(c), $(s);
		var b = X(s, 2), x = (e) => {
			var n = ar(), a = H(n);
			E(a, 18, () => t.sessions, (e) => e, (e, n, i) => {
				{
					let n = W(() => F(r) + 1), a = W(() => F(i) + 1), o = W(() => t.sessions.length > 1 ? () => t.sessions.splice(F(i), 1) : null);
					ir(e, {
						get label() {
							return `Week ${F(n) ?? ""}, run ${F(a) ?? ""}`;
						},
						get ondelete() {
							return F(o);
						},
						get session() {
							return t.sessions[F(i)];
						},
						set session(e) {
							t.sessions[F(i)] = e;
						}
					});
				}
			});
			var o = X(a, 2), s = G(o), c = X(s, 2), l = X(c, 2);
			$(o), Z(() => {
				s.disabled = t.sessions.length >= 7, c.disabled = u.weeks.length >= 52, l.disabled = u.weeks.length <= 1;
			}), z("click", s, () => t.sessions.push(i())), z("click", c, () => _(F(r) + 1, Fe(t))), z("click", l, () => {
				u.weeks.splice(F(r), 1), K(d, -1);
			}), R(e, n);
		};
		a(b, (e) => {
			F(d) === F(r) && e(x);
		}), $(o), Z((e) => {
			f(o, "aria-labelledby", `${n}-w${F(r) ?? ""}`), f(c, "id", `${n}-w${F(r) ?? ""}`), f(c, "aria-expanded", F(d) === F(r)), v(l, `Week ${F(r) + 1} `), v(m, `· ${e ?? ""}`), v(y, F(d) === F(r) ? "▾" : "▸");
		}, [() => g(t.sessions.length)]), z("click", c, () => K(d, F(d) === F(r) ? -1 : F(r), !0)), R(e, o);
	});
	var j = X(A, 2), M = X(j, 2), N = (e) => {
		var t = sr(), n = J(t, !0);
		Z(() => v(n, F(m))), R(e, t);
	};
	a(M, (e) => {
		F(m) && e(N);
	});
	var P = X(M, 2);
	$(b), Z(() => {
		v(C, t.mode === "edit" ? "Edit plan" : "New plan"), j.disabled = u.weeks.length >= 52, P.disabled = F(p);
	}), z("click", x, function(...e) {
		t.onback?.apply(this, e);
	}), mt(D, () => u.name, (e) => u.name = e), ae(k, () => u.loop, (e) => u.loop = e), z("click", j, () => _(u.weeks.length, { sessions: [i()] })), z("click", P, y), R(e, b), Y();
}
B(["click"]);
// src/lib/ui/PlanPicker.svelte
var ur = g("<button type=\"button\" class=\"btn danger press\">Stop plan</button>"), dr = g("<p class=\"msg\" role=\"status\"> </p>"), fr = g("<span role=\"img\" aria-label=\"In use\">🔒</span>"), pr = g("<span class=\"mini svelte-1kupfy5\">Current</span>"), mr = g("<a class=\"caption by svelte-1kupfy5\" target=\"_blank\" rel=\"noopener noreferrer\"> </a>"), hr = g("<span class=\"caption by svelte-1kupfy5\"> </span>"), gr = g("<span class=\"ask svelte-1kupfy5\"> </span> <button type=\"button\" class=\"btn press\">Cancel</button> <button type=\"button\" class=\"btn danger press\">Delete</button>", 1), _r = g("<button type=\"button\" class=\"btn danger press\">Delete</button>"), vr = g("<button type=\"button\" class=\"btn press\" data-op=\"edit\">Edit</button> <!>", 1), yr = g("<button type=\"button\" class=\"btn press\" data-op=\"copy\">Copy & edit</button> <!>", 1), br = g("<div class=\"acts svelte-1kupfy5\"><div class=\"stepper svelte-1kupfy5\" role=\"group\" aria-label=\"Start week\"><span class=\"lbl svelte-1kupfy5\" aria-hidden=\"true\">Start at week</span> <button type=\"button\" class=\"pm press\" aria-label=\"Earlier start week\">−</button> <output aria-live=\"polite\" class=\"svelte-1kupfy5\"> </output> <button type=\"button\" class=\"pm press\" aria-label=\"Later start week\">+</button></div> <button type=\"button\" class=\"btn primary press wide svelte-1kupfy5\">Start today</button> <!></div>"), xr = g("<li class=\"svelte-1kupfy5\"><button type=\"button\" class=\"row svelte-1kupfy5\"><span class=\"name svelte-1kupfy5\"> <!> <!></span> <span class=\"caption\"> </span></button> <!> <!></li>"), Sr = g("<button type=\"button\" class=\"btn press\" data-op=\"new\">New plan</button>"), Cr = g("<ul class=\"card svelte-1kupfy5\"></ul> <!>", 1), wr = g("<div class=\"picker svelte-1kupfy5\"><button type=\"button\" class=\"back-link press\"><span aria-hidden=\"true\">‹</span> Back</button> <h2 class=\"heading svelte-1kupfy5\"> </h2> <!> <!></div>");
function Tr(e, n) {
	let r = tt();
	q(n, !0);
	let i = V(n, "people", 19, () => ({})), o = V(n, "reopen", 3, null), s = W(() => n.viewer?.person != null), c = Q(null), l = Q(null), u = Q(null), d = Q(1), p = Q(!1), m = Q(null), h, g, _ = () => ie("plans").then((e) => K(c, e.plans, !0), (e) => K(l, e, !0));
	Ne(async () => {
		o() || h.focus(), await _(), o() && (K(u, o().id ?? null, !0), await t(), (g?.querySelector(`[data-op="${o().mode}"]`) ?? h)?.focus());
	});
	let b = (e) => {
		try {
			return new URL(e).hostname.replace(/^www\./, "");
		} catch {
			return "Source";
		}
	};
	function x(e) {
		K(u, F(u) === e.id ? null : e.id, !0), K(d, e.id === n.current?.plan ? n.current.week ?? 1 : 1, !0), K(m, null);
	}
	async function S(e, t, r) {
		K(p, !0);
		let i = await Wt(e);
		K(p, !1), jt(i.error ?? (i.from && i.from !== y() ? `Starts tomorrow: today's run already counted for ${n.current?.name}` : t)), i.error || r();
	}
	let C = (e) => S({
		op: "start",
		person: n.person,
		plan: e.id,
		start_week: F(d)
	}, `Started ${e.name}`, n.onback), w = () => S({
		op: "stop",
		person: n.person
	}, "Plan stopped", n.onback), T = (e) => S({
		op: "delete",
		id: e.id
	}, `Deleted ${e.name}`, () => {
		K(u, K(m, null), !0), _();
	});
	var D = wr(), O = G(D);
	U(O, (e) => h = e, () => h);
	var k = X(O, 2), A = J(k, !0), j = X(k, 2), M = (e) => {
		var t = ur();
		Z(() => t.disabled = F(p)), z("click", t, w), R(e, t);
	};
	a(j, (e) => {
		n.current && e(M);
	});
	var N = X(j, 2), P = (e) => {
		var t = dr(), n = J(t, !0);
		Z(() => v(n, F(l) ? F(l).status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant" : "Loading…")), R(e, t);
	}, ee = (e) => {
		var t = Cr(), o = H(t);
		E(o, 21, () => F(c), (e) => e.id, (e, t) => {
			let r = W(() => F(u) === F(t).id);
			var o = xr(), c = G(o), l = G(c), h = G(l), g = X(h), _ = (e) => {
				var t = fr();
				R(e, t);
			};
			a(g, (e) => {
				F(t).used && e(_);
			});
			var y = X(g, 2), S = (e) => {
				var t = pr();
				R(e, t);
			};
			a(y, (e) => {
				F(t).id === n.current?.plan && e(S);
			}), $(l);
			var w = X(l, 2), E = J(w, !0);
			$(c);
			var D = X(c, 2), O = (e) => {
				var n = mr(), r = J(n, !0);
				Z((e) => {
					f(n, "href", F(t).source), v(r, e);
				}, [() => b(F(t).source)]), R(e, n);
			}, k = (e) => {
				var n = hr(), r = J(n);
				Z(() => v(r, `by ${i()[F(t).by]?.name ?? F(t).by ?? ""}`)), R(e, n);
			};
			a(D, (e) => {
				F(t).source ? e(O) : F(t).by && e(k, 1);
			});
			var A = X(D, 2), j = (e) => {
				var r = br(), i = G(r), o = X(G(i), 2), c = X(o, 2), l = J(c, !0), u = X(c, 2);
				$(i);
				var f = X(i, 2), h = X(f, 2), g = (e) => {
					var r = yr(), i = H(r), o = X(i, 2), s = (e) => {
						var r = vr(), i = H(r), o = X(i, 2), s = (e) => {
							var n = gr(), r = H(n), i = J(r), a = X(r, 2), o = X(a, 2);
							Z(() => {
								v(i, `Delete ${F(t).name ?? ""}?`), o.disabled = F(p);
							}), z("click", a, () => K(m, null)), z("click", o, () => T(F(t))), R(e, n);
						}, c = (e) => {
							var n = _r();
							z("click", n, () => K(m, F(t).id, !0)), R(e, n);
						};
						a(o, (e) => {
							F(m) === F(t).id ? e(s) : e(c, -1);
						}), z("click", i, () => n.onbuild(F(t), "edit")), R(e, r);
					};
					a(o, (e) => {
						F(t).custom && !F(t).used && e(s);
					}), z("click", i, () => n.onbuild(F(t), "copy")), R(e, r);
				};
				a(h, (e) => {
					F(s) && e(g);
				}), $(r), Z(() => {
					o.disabled = F(d) <= 1, v(l, F(d)), u.disabled = F(d) >= F(t).weeks.length, f.disabled = F(p);
				}), z("click", o, () => Te(d, -1)), z("click", u, () => Te(d)), z("click", f, () => C(F(t))), R(e, r);
			};
			a(A, (e) => {
				F(r) && e(j);
			}), $(o), Z((e) => {
				f(c, "aria-expanded", F(r)), v(h, `${F(t).name ?? ""} `), v(E, e);
			}, [() => fe(F(t))]), z("click", c, () => x(F(t))), R(e, o);
		}), $(o);
		var l = X(o, 2), h = (e) => {
			var t = Sr();
			z("click", t, () => n.onbuild(null, "new")), R(e, t);
		};
		a(l, (e) => {
			F(s) && e(h);
		}), Z(() => f(o, "aria-labelledby", `${r}-t`)), R(e, t);
	};
	a(N, (e) => {
		F(c) ? e(ee, -1) : e(P);
	}), $(D), U(D, (e) => g = e, () => g), Z(() => {
		f(k, "id", `${r}-t`), v(A, n.current ? "Change plan" : "Choose a plan");
	}), z("click", O, function(...e) {
		n.onback?.apply(this, e);
	}), R(e, D), Y();
}
B(["click"]);
// src/lib/ui/RecordsDialog.svelte
var Er = g("<li class=\"svelte-18znx9k\"><span> <b class=\"svelte-18znx9k\"> </b> </span></li>"), Dr = g("<h3 class=\"svelte-18znx9k\"> </h3> <ul class=\"svelte-18znx9k\"></ul>", 1);
function Or(e, t) {
	q(t, !0);
	let n;
	function r(e = null) {
		let t = n.show();
		t && (t.scrollTop = 0, e && t.querySelector(`[data-group="${e}"]`)?.scrollIntoView({ block: "start" }));
	}
	var i = { open: r };
	return U(Mn(e, {
		title: "All records",
		drag: !0,
		children: (e, n) => {
			var r = ue(), i = H(r);
			E(i, 17, () => t.groups, (e) => e.group, (e, t) => {
				var n = Dr(), r = H(n), i = J(r, !0), a = X(r, 2);
				E(a, 21, () => F(t).lifts, (e) => e.id, (e, t) => {
					var n = Er(), r = G(n), i = G(r), a = X(i), o = J(a, !0), s = X(a);
					$(r), $(n), Z((e, n) => {
						v(i, `${F(t).name ?? ""} · `), v(o, e), v(s, ` · ${n ?? ""}`);
					}, [() => p(F(t)), () => Ce(F(t).date)]), R(e, n);
				}), $(a), Z(() => {
					f(r, "data-group", F(t).group), v(i, F(t).group);
				}), R(e, n);
			}), R(e, r);
		},
		$$slots: { default: !0 }
	}), (e) => n = e, () => n), Y(i);
}
// src/lib/ui/StepBars.svelte
var kr = g("<li><span class=\"col svelte-1f099m\" aria-hidden=\"true\"><i></i></span> <span class=\"day svelte-1f099m\" aria-hidden=\"true\"> </span></li>"), Ar = g("<span class=\"goal svelte-1f099m\" aria-hidden=\"true\"></span>"), jr = g("<div class=\"chart svelte-1f099m\"><ul aria-label=\"Steps this week\" class=\"svelte-1f099m\"></ul> <!></div>");
function Mr(e, t) {
	q(t, !0);
	let n = (e) => (/* @__PURE__ */ new Date(`${e}T00:00:00Z`)).toLocaleDateString("en-GB", {
		weekday: "long",
		timeZone: "UTC"
	}), r = (e) => `${n(e.date)} ${e.steps.toLocaleString("en-US")} steps`;
	var i = jr(), o = G(i);
	E(o, 21, () => t.bars, (e) => e.date, (e, t) => {
		var n = kr();
		let i;
		var a = G(n), o = G(a);
		let s, c;
		$(a);
		var l = X(a, 2), u = J(l, !0);
		$(n), Z((e) => {
			f(n, "aria-label", e), f(n, "aria-hidden", F(t).future ? "true" : void 0), f(n, "aria-current", F(t).isToday ? "date" : void 0), i = A(n, 1, "svelte-1f099m", null, i, { today: F(t).isToday }), s = A(o, 1, "svelte-1f099m", null, s, {
				active: F(t).active,
				future: F(t).future
			}), c = O(o, "", c, { height: `${F(t).frac * 100}%` }), v(u, F(t).label);
		}, [() => F(t).future ? void 0 : r(F(t))]), R(e, n);
	}), $(o);
	var s = X(o, 2), c = (e) => {
		var n = Ar();
		let r;
		Z(() => r = O(n, "", r, { bottom: `calc(1.5rem + (100% - 1.5rem) * ${t.goalFrac ?? ""})` })), R(e, n);
	};
	a(s, (e) => {
		t.goalFrac !== null && e(c);
	}), $(i), R(e, i), Y();
}
// src/lib/ui/Progress.svelte
var Nr = g("<div class=\"card steps svelte-kr1x1f\"><!> <p class=\"caption svelte-kr1x1f\"> </p></div>"), Pr = g("<li class=\"svelte-kr1x1f\"><button type=\"button\" class=\"grp svelte-kr1x1f\"><span class=\"g svelte-kr1x1f\"> </span><span> <b class=\"svelte-kr1x1f\"> </b></span></button></li>"), Fr = g("<ul class=\"svelte-kr1x1f\"></ul> <button type=\"button\" class=\"btn more svelte-kr1x1f\"> </button>", 1), Ir = g("<p class=\"caption empty svelte-kr1x1f\">Your heaviest sets appear here after your first gym session.</p>"), Lr = g("<span class=\"k svelte-kr1x1f\"><span class=\"chip svelte-kr1x1f\" aria-hidden=\"true\">⚡</span>Fastest 1 km</span> <span class=\"v run svelte-kr1x1f\"> </span>", 1), Rr = g("<button type=\"button\" class=\"row svelte-kr1x1f\"><!></button>"), zr = g("<div class=\"row svelte-kr1x1f\"><!></div>"), Br = g("<p class=\"caption empty svelte-kr1x1f\">Run 1 km with GPS to set your first time.</p>"), Vr = g("<!> <div class=\"card svelte-kr1x1f\"><!></div> <div class=\"card rows svelte-kr1x1f\"><!> <div class=\"row svelte-kr1x1f\"><span class=\"k svelte-kr1x1f\">Longest session</span><span class=\"v svelte-kr1x1f\"> </span></div> <div class=\"row svelte-kr1x1f\"><span class=\"k svelte-kr1x1f\">Total lifted</span><span class=\"v svelte-kr1x1f\"> </span></div></div> <!>", 1);
function Hr(e, t) {
	q(t, !0);
	let n = W(() => t.person.week.goal.steps ?? 0), r = W(() => $e(t.person.steps_week, F(n), y())), i = W(() => t.person.pbs.lifts ?? []), o = W(() => j(F(i))), s, c = W(() => t.person.pbs.fastest_1k), l = W(() => t.person.pbs.gym_tonnes.toLocaleString(void 0, { maximumFractionDigits: 1 }));
	var u = Vr(), d = H(u), f = (e) => {
		var t = Nr(), n = G(t);
		Mr(n, {
			get bars() {
				return F(r).bars;
			},
			get goalFrac() {
				return F(r).goalFrac;
			}
		});
		var i = X(n, 2), a = J(i, !0);
		$(t), Z((e) => v(a, e), [() => Ee(F(r).bars)]), R(e, t);
	};
	a(d, (e) => {
		F(r) && e(f);
	});
	var m = X(d, 2), g = G(m), _ = (e) => {
		var t = Fr(), n = H(t);
		E(n, 21, () => F(o), (e) => e.group, (e, t) => {
			var n = Pr(), r = G(n), i = G(r), a = J(i, !0), o = X(i), c = G(o), l = X(c), u = J(l, !0);
			$(o), $(r), $(n), Z((e) => {
				v(a, F(t).group), v(c, `${F(t).lift.name ?? ""} · `), v(u, e);
			}, [() => p(F(t).lift)]), z("click", r, () => s.open(F(t).group)), R(e, n);
		}), $(n);
		var r = X(n, 2), a = J(r);
		Z(() => v(a, `All records (${F(i).length ?? ""})`)), z("click", r, () => s.open()), R(e, t);
	}, b = (e) => {
		var t = Ir();
		R(e, t);
	};
	a(g, (e) => {
		F(i).length ? e(_) : e(b, -1);
	}), $(m);
	var x = X(m, 2), S = G(x), C = (e) => {
		let n = (e) => {
			var t = Lr(), n = X(H(t), 2), r = J(n);
			Z((e, t) => v(r, `${e ?? ""} · ${t ?? ""}`), [() => h(F(c).seconds), () => Ce(F(c).date)]), R(e, t);
		};
		var r = ue(), i = H(r), o = (e) => {
			var r = Rr(), i = G(r);
			n(i), $(r), z("click", r, () => t.onopen({ key: F(c).key })), R(e, r);
		}, s = (e) => {
			var t = zr(), r = G(t);
			n(r), $(t), R(e, t);
		};
		a(i, (e) => {
			F(c).key ? e(o) : e(s, -1);
		}), R(e, r);
	}, w = (e) => {
		var t = Br();
		R(e, t);
	};
	a(S, (e) => {
		F(c) ? e(C) : e(w, -1);
	});
	var T = X(S, 2), D = X(G(T)), O = J(D);
	$(T);
	var k = X(T, 2), A = X(G(k)), M = J(A);
	$(k), $(x);
	var N = X(x, 2);
	{
		let e = W(() => Ve(F(i)));
		U(Or(N, { get groups() {
			return F(e);
		} }), (e) => s = e, () => s);
	}
	Z((e) => {
		v(O, `${e ?? ""} km`), v(M, `${F(l) ?? ""} t`);
	}, [() => t.person.pbs.longest_session_km.toFixed(1)]), R(e, u), Y();
}
B(["click"]);
// src/lib/ui/Shoes.svelte
var Ur = g("<span class=\"label svelte-eu7fja\"> </span>"), Wr = g("<li><div class=\"top svelte-eu7fja\"><span class=\"name svelte-eu7fja\"> </span><span class=\"km svelte-eu7fja\"> </span></div> <span class=\"bar svelte-eu7fja\" aria-hidden=\"true\"><i class=\"svelte-eu7fja\"></i></span> <div class=\"caption svelte-eu7fja\"><span> </span> <!></div></li>"), Gr = g("<ul class=\"card svelte-eu7fja\"></ul>");
function Kr(e, t) {
	q(t, !0);
	let n = W(() => t.shoes.map(Ze));
	var r = Gr();
	E(r, 23, () => F(n), (e, n) => t.shoes[n].id, (e, t) => {
		var n = Wr(), r = G(n), i = G(r), o = J(i, !0), s = X(i), c = J(s, !0);
		$(r);
		var l = X(r, 2), u = G(l);
		let d;
		$(l);
		var f = X(l, 2), p = G(f), m = J(p, !0), h = X(p, 2), g = (e) => {
			var n = Ur(), r = J(n, !0);
			Z(() => v(r, F(t).label)), R(e, n);
		};
		a(h, (e) => {
			F(t).label && e(g);
		}), $(f), $(n), Z(() => {
			A(n, 1, P(F(t).state), "svelte-eu7fja"), v(o, F(t).name), v(c, F(t).km), d = O(u, "", d, { width: `${F(t).frac * 100}%` }), v(m, F(t).detail);
		}), R(e, n);
	}), $(r), R(e, r), Y();
}
// src/lib/ui/ShoesDialog.svelte
var qr = g("<span class=\"mini svelte-1bogt6u\">Current</span>"), Jr = g("<span class=\"ask svelte-1bogt6u\"> </span> <button type=\"button\" class=\"btn\">Cancel</button> <button type=\"button\" class=\"btn danger svelte-1bogt6u\">Retire</button>", 1), Yr = g("<button type=\"button\" class=\"btn\">Set current</button>"), Xr = g("<!> <button type=\"button\" class=\"btn danger svelte-1bogt6u\">Retire</button>", 1), Zr = g("<li class=\"svelte-1bogt6u\"><div class=\"top svelte-1bogt6u\"><span class=\"name svelte-1bogt6u\"> <!></span> <span class=\"caption\"> </span></div> <div class=\"acts svelte-1bogt6u\"><label class=\"svelte-1bogt6u\">Replace at <input type=\"number\" inputmode=\"numeric\" class=\"svelte-1bogt6u\"/> km</label> <!></div></li>"), Qr = g("<p class=\"caption note svelte-1bogt6u\">No current shoe: new runs count on no shoe until you set one.</p>"), $r = g("<ul class=\"svelte-1bogt6u\"></ul> <!>", 1), ei = g("<p class=\"caption note svelte-1bogt6u\">No shoes yet.</p>"), ti = g("<p class=\"error svelte-1bogt6u\" role=\"alert\"> </p>"), ni = g("<!> <form class=\"svelte-1bogt6u\"><h3 class=\"svelte-1bogt6u\">Add a shoe</h3> <label class=\"svelte-1bogt6u\">Name <input type=\"text\" class=\"svelte-1bogt6u\"/></label> <label class=\"svelte-1bogt6u\">Replace at (km) <input type=\"number\" inputmode=\"numeric\" class=\"svelte-1bogt6u\"/></label> <!> <button type=\"submit\" class=\"btn add svelte-1bogt6u\">Add</button></form>", 1);
function ri(e, t) {
	q(t, !0);
	let n = W(() => t.shoes.map((e) => ({
		...Ze(e),
		id: e.id,
		limit: e.limit,
		current: !!e.current
	}))), r, i = Q(""), o = Q(Se(700)), s = Q(null), c = Q(!1), l = Q(null);
	function u() {
		r.show();
	}
	function d() {
		K(l, null), K(s, null);
	}
	async function p(e) {
		K(c, !0);
		let t = await zt(e);
		return K(c, !1), t;
	}
	async function m(e) {
		e.preventDefault();
		let n = Re(F(i), F(o));
		K(s, n.error ?? null, !0), !F(s) && await p({
			op: "add",
			person: t.person,
			...n
		}) && K(i, "");
	}
	async function h(e, t) {
		let n = Re(void 0, e.currentTarget.value, { partial: !0 });
		K(s, n.error ?? null, !0), F(s) ? e.currentTarget.value = t.limit : n.replace_at_km !== t.limit && await p({
			op: "update",
			id: t.id,
			...n
		});
	}
	async function g(e) {
		K(l, null), await p({
			op: "retire",
			id: e.id
		});
	}
	var _ = { open: u };
	return U(Mn(e, {
		title: "Manage shoes",
		onclose: d,
		children: (e, r) => {
			var u = ni(), d = H(u), _ = (e) => {
				var r = $r(), i = H(r);
				E(i, 21, () => F(n), (e) => e.id, (e, n) => {
					var r = Zr(), i = G(r), o = G(i), s = G(o, !0), u = X(s), d = (e) => {
						var t = qr();
						R(e, t);
					};
					a(u, (e) => {
						F(n).current && e(d);
					}), $(o);
					var m = X(o, 2), _ = J(m, !0);
					$(i);
					var y = X(i, 2), b = G(y), x = X(G(b));
					L(x), ge(), $(b);
					var S = X(b, 2), C = (e) => {
						var t = Jr(), r = H(t), i = J(r), a = X(r, 2), o = X(a, 2);
						Z(() => {
							v(i, `Retire ${F(n).name ?? ""}?`), o.disabled = F(c);
						}), z("click", a, () => K(l, null)), z("click", o, () => g(F(n))), R(e, t);
					}, w = (e) => {
						var r = Xr(), i = H(r), o = (e) => {
							var r = Yr();
							Z(() => r.disabled = F(c)), z("click", r, () => p({
								op: "current",
								person: t.person,
								id: F(n).id
							})), R(e, r);
						};
						a(i, (e) => {
							F(n).current || e(o);
						});
						var s = X(i, 2);
						Z(() => s.disabled = F(c)), z("click", s, () => K(l, F(n).id, !0)), R(e, r);
					};
					a(S, (e) => {
						F(l) === F(n).id ? e(C) : e(w, -1);
					}), $(y), $(r), Z(() => {
						v(s, F(n).name), v(_, F(n).km), f(x, "min", Pe.replace_at_km[0]), f(x, "max", Pe.replace_at_km[1]), f(x, "step", Pe.replace_at_km[2]), M(x, F(n).limit), x.disabled = F(c);
					}), z("change", x, (e) => h(e, F(n))), R(e, r);
				}), $(i);
				var o = X(i, 2), s = (e) => {
					var t = Qr();
					R(e, t);
				}, u = W(() => !F(n).some((e) => e.current));
				a(o, (e) => {
					F(u) && e(s);
				}), R(e, r);
			}, y = (e) => {
				var t = ei();
				R(e, t);
			};
			a(d, (e) => {
				F(n).length ? e(_) : e(y, -1);
			});
			var b = X(d, 2), x = X(G(b), 2), S = X(G(x));
			L(S), $(x);
			var C = X(x, 2), w = X(G(C));
			L(w), $(C);
			var T = X(C, 2), D = (e) => {
				var t = ti(), n = J(t, !0);
				Z(() => v(n, F(s))), R(e, t);
			};
			a(T, (e) => {
				F(s) && e(D);
			});
			var O = X(T, 2);
			$(b), Z(() => {
				f(S, "maxlength", Pe.name[1]), S.disabled = F(c), f(w, "min", Pe.replace_at_km[0]), f(w, "max", Pe.replace_at_km[1]), f(w, "step", Pe.replace_at_km[2]), w.disabled = F(c), O.disabled = F(c);
			}), me("submit", b, m), mt(S, () => F(i), (e) => K(i, e)), mt(w, () => F(o), (e) => K(o, e)), R(e, u);
		},
		$$slots: { default: !0 }
	}), (e) => r = e, () => r), Y(_);
}
B(["change", "click"]);
// src/lib/ui/WorkoutDialog.svelte
var ii = g("<p class=\"msg\" role=\"status\"> </p>"), ai = g("<p class=\"msg\" role=\"status\">Loading…</p>"), oi = g("<span class=\"mini svelte-1uaoa1p\"> </span>"), si = g("<span class=\"mini off svelte-1uaoa1p\"> </span>"), ci = g("<div><dt class=\"svelte-1uaoa1p\"> </dt><dd class=\"svelte-1uaoa1p\"> </dd></div>"), li = g("<option disabled=\"\"> </option>"), ui = g("<option> </option>"), di = g("<div class=\"shoe svelte-1uaoa1p\"><dt class=\"svelte-1uaoa1p\"><label>Shoe</label></dt><dd class=\"svelte-1uaoa1p\"><select class=\"svelte-1uaoa1p\"><!><!></select></dd></div>"), fi = g("<dl class=\"svelte-1uaoa1p\"><!> <!></dl>"), pi = g("<p class=\"caption note svelte-1uaoa1p\"> </p>"), mi = g("<h3 class=\"svelte-1uaoa1p\">Type</h3> <p class=\"check svelte-1uaoa1p\">This type doesn't count. Choose what it was; a removed workout counts again.</p> <div class=\"acts review svelte-1uaoa1p\"><select aria-label=\"Change the type to\" class=\"svelte-1uaoa1p\"><option disabled=\"\">Choose a type</option><!></select></div>", 1), hi = g("<p> </p>"), gi = g("<p class=\"check svelte-1uaoa1p\"> </p>"), _i = g("<button type=\"button\">Not a run…</button>"), vi = g("<select aria-label=\"Change the type to\" class=\"svelte-1uaoa1p\"><option disabled=\"\">Choose a type</option><!><!></select>"), yi = g("<button type=\"button\" class=\"link svelte-1uaoa1p\">Clear decision</button>"), bi = g("<div class=\"acts review svelte-1uaoa1p\"><button type=\"button\">Counts for the plan day</button> <button type=\"button\">A run, not the programme</button> <!> <!> <!></div>"), xi = g("<h3 class=\"svelte-1uaoa1p\">Programme</h3> <!> <!>", 1), Si = g("<p class=\"caption note svelte-1uaoa1p\">Map unavailable</p>"), Ci = g("<div class=\"ph svelte-1uaoa1p\" aria-hidden=\"true\"></div>"), wi = g("<h3 class=\"svelte-1uaoa1p\"> </h3> <!>", 1), Ti = g("<!> <!>", 1), Ei = g("<li class=\"svelte-1uaoa1p\"><span class=\"zn svelte-1uaoa1p\"> <small class=\"svelte-1uaoa1p\"> </small></span> <span class=\"bar svelte-1uaoa1p\"><span class=\"svelte-1uaoa1p\"></span></span> <span class=\"num svelte-1uaoa1p\"> </span></li>"), Di = g("<h3 class=\"svelte-1uaoa1p\">Heart-rate zones</h3> <ul class=\"zones svelte-1uaoa1p\"></ul>", 1), Oi = g("<tr><td class=\"svelte-1uaoa1p\"> </td><td class=\"svelte-1uaoa1p\"> </td><td class=\"svelte-1uaoa1p\"> </td><td class=\"svelte-1uaoa1p\"> </td><td class=\"svelte-1uaoa1p\"> </td></tr>"), ki = g("<h3 class=\"svelte-1uaoa1p\">Splits</h3> <table class=\"svelte-1uaoa1p\"><thead><tr><th class=\"svelte-1uaoa1p\">Km</th><th class=\"svelte-1uaoa1p\">Time</th><th class=\"svelte-1uaoa1p\"> </th><th class=\"svelte-1uaoa1p\">HR</th><th class=\"svelte-1uaoa1p\">Climb</th></tr></thead><tbody></tbody></table>", 1), Ai = g("<span role=\"img\" aria-label=\"Record\">🏆</span>"), ji = g("<li class=\"svelte-1uaoa1p\"> <b class=\"svelte-1uaoa1p\"> </b><!></li>"), Mi = g("<h3 class=\"svelte-1uaoa1p\">Exercises</h3> <ul class=\"gym svelte-1uaoa1p\"><!> <li class=\"vol svelte-1uaoa1p\">Total volume · <b class=\"svelte-1uaoa1p\"> </b></li></ul>", 1), Ni = g("<span class=\"ask svelte-1uaoa1p\">Delete manual entry?</span> <button type=\"button\" class=\"btn\">Cancel</button> <button type=\"button\" class=\"btn danger svelte-1uaoa1p\">Delete</button>", 1), Pi = g("<button type=\"button\"> </button>"), Fi = g("<div class=\"acts svelte-1uaoa1p\"><!></div>"), Ii = g("<p class=\"sub svelte-1uaoa1p\"> <!> <!></p> <!> <!> <!> <!> <!> <!> <!> <!> <!>", 1);
function Li(e, t) {
	let n = tt();
	q(t, !0);
	let i = V(t, "shoes", 3, null), o = V(t, "reviewTypes", 19, () => ({})), s = V(t, "retypeTypes", 19, () => ({})), c = () => import("./viz-DbYEMtFv.js"), l, u = Q(null), d = Q(null), p = Q(null), h = Q(null), g = Q(null), _ = Q(!1), y = Q(!1), b = 0;
	async function x(e) {
		let n = l.show();
		if (!n) return;
		let r = ++b;
		K(u, e), K(d, K(p, K(g, null))), K(_, K(y, !1), !0), n.scrollTop = 0;
		try {
			let n = await ie(`workout?person=${encodeURIComponent(t.person)}&key=${encodeURIComponent(e.key)}`);
			if (r !== b) return;
			K(d, n), (n.route?.length || n.series) && !F(h) && c().then((e) => K(h, e), (e) => r === b && K(g, e));
		} catch (e) {
			r === b && K(p, e);
		}
	}
	function S() {
		b++, K(u, K(d, null));
	}
	let C = W(() => F(u) && `${t.person}/${F(u).key}`), w = W(() => F(C) && Ct[F(C)]), T = W(() => {
		if (!F(u)) return null;
		let e = t.feed.find((e) => e.key === F(u).key) ?? {
			...F(d)?.summary,
			...F(u),
			excluded: wt[F(C)] ?? F(u).excluded ?? !1
		};
		return F(w) && F(w).want !== null ? {
			...e,
			excluded: F(w).want
		} : e;
	}), D = W(() => F(d) && F(T) ? Le(t.viewer, t.person, F(T)) : {
		remove: null,
		shoe: !1
	}), k = W(() => F(D).shoe && i() ? ve(i(), t.runShoes?.[F(u).key]) : null), j = W(() => F(d) && it(F(d).summary)), M = W(() => F(d) ? _e(F(d)).filter(([e]) => !(e === "Shoe" && F(k)?.options.length)) : []), N = W(() => F(d) && qe(F(d))), P = W(() => F(d) && ke(F(d).zones, F(d).max_hr)), ee = W(() => F(d) ? we(F(d)) : []), te = W(() => F(d) && Xe(F(d).gym)), re = W(() => F(d) && ct(F(d))), ae = W(() => F(T)?.check ?? null), I = W(() => F(T)?.review ?? null), L = W(() => o()[F(T)?.source] ?? []), oe = W(() => F(D).remove !== null && F(T)?.reason === "type" ? s()[F(T).source] ?? [] : []), se = W(() => F(T)?.km && F(T).minutes ? F(T).km / (F(T).minutes / 60) : null), ce = (e) => e.status === 404 ? "Workout not found" : e.status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant";
	async function le(e) {
		let n = e.currentTarget;
		await Ht(t.person, F(u).key, Number(n.value)) || (n.value = String(F(k).value));
	}
	let de = (e, n = null, r = "") => Bt(t.person, F(u).key, e, n, r);
	async function fe(e) {
		let t = e.currentTarget.value;
		await de("type", t, F(L).find((e) => e.match === t)?.name ?? t);
	}
	async function B(e) {
		let n = e.currentTarget.value;
		await Vt(t.person, F(u).key, n, F(oe).find((e) => e.match === n)?.name ?? n);
	}
	let pe = {
		remove: "Remove",
		restore: "Restore",
		delete: "Delete"
	};
	function me() {
		F(D).remove === "delete" ? K(_, !0) : It(t.person, F(u).key, F(D).remove);
	}
	var he = { open: x };
	{
		let i = W(() => F(j)?.title ?? F(u)?.name ?? "Workout");
		U(Mn(e, {
			get title() {
				return F(i);
			},
			drag: !0,
			wide: !0,
			onclose: S,
			children: (e, i) => {
				var o = ue(), s = H(o), c = (e) => {
					var t = ii(), n = J(t, !0);
					Z((e) => v(n, e), [() => ce(F(p))]), R(e, t);
				}, b = (e) => {
					var t = ai();
					R(e, t);
				}, x = (e) => {
					var i = Ii(), o = H(i), s = G(o), c = X(s), p = (e) => {
						var t = oi(), n = J(t, !0);
						Z(() => v(n, F(j).plan)), R(e, t);
					};
					a(c, (e) => {
						F(j).plan && e(p);
					});
					var b = X(c, 2), x = (e) => {
						var t = si(), n = J(t, !0);
						Z((e) => v(n, e), [() => ft(F(T)).label]), R(e, t);
					}, S = W(() => F(T) && ft(F(T)).label);
					a(b, (e) => {
						F(S) && e(x);
					}), $(o);
					var C = X(o, 2), ie = (e) => {
						var t = fi(), i = G(t);
						E(i, 17, () => F(M), ([e, t]) => e, (e, t) => {
							var n = W(() => be(F(t), 2));
							let r = () => F(n)[0], i = () => F(n)[1];
							var a = ci(), o = G(a), s = J(o, !0), c = X(o), l = J(c, !0);
							$(a), Z(() => {
								v(s, r()), v(l, i());
							}), R(e, a);
						});
						var o = X(i, 2), s = (e) => {
							var t = di(), i = G(t), o = J(i), s = X(i), c = G(s), l = G(c), u = (e) => {
								var t = li(), n = J(t, !0);
								t.value = t.__value = "", Z(() => v(n, F(k).extra)), R(e, t);
							};
							a(l, (e) => {
								F(k).extra && e(u);
							});
							var d = X(l);
							E(d, 17, () => F(k).options, (e) => e.id, (e, t) => {
								var n = ui(), r = J(n, !0), i = {};
								Z(() => {
									v(r, F(t).label), i !== (i = F(t).id) && (n.value = (n.__value = i) ?? "");
								}), R(e, n);
							}), $(c);
							var p;
							r(c), $(s), $(t), Z(() => {
								f(o, "for", `${n}-shoe`), f(c, "id", `${n}-shoe`), p !== (p = F(k).value) && (c.value = (c.__value = p) ?? "", Be(c, p));
							}), z("change", c, le), R(e, t);
						};
						a(o, (e) => {
							F(k)?.options.length && e(s);
						}), $(t), R(e, t);
					};
					a(C, (e) => {
						(F(M).length || F(k)?.options.length) && e(ie);
					});
					var ce = X(C, 2), he = (e) => {
						var t = pi(), n = J(t, !0);
						Z((e) => v(n, e), [() => xe(F(d).note)]), R(e, t);
					}, V = W(() => xe(F(d).note));
					a(ce, (e) => {
						F(V) && e(he);
					});
					var _e = X(ce, 2), ve = (e) => {
						var t = mi(), n = X(H(t), 4), r = G(n), i = G(r);
						i.value = i.__value = "";
						var a = X(i);
						E(a, 17, () => F(oe), (e) => e.match, (e, t) => {
							var n = ui(), r = J(n, !0), i = {};
							Z(() => {
								v(r, F(t).name), i !== (i = F(t).match) && (n.value = (n.__value = i) ?? "");
							}), R(e, n);
						}), $(r), r.value = r.__value = "", $(n), z("change", r, B), R(e, t);
					};
					a(_e, (e) => {
						F(oe).length && e(ve);
					});
					var ye = X(_e, 2), U = (e) => {
						var t = xi(), n = X(H(t), 2), i = (e) => {
							var t = hi();
							let n;
							var r = J(t, !0);
							Z((e) => {
								n = A(t, 1, "check svelte-1uaoa1p", null, n, { warn: F(T).needs_review }), v(r, e);
							}, [() => je(F(ae), F(se), F(T).km)]), R(e, t);
						}, o = (e) => {
							var t = gi(), n = J(t);
							Z((e) => v(n, `Changed to ${e ?? ""}`), [() => F(L).find((e) => e.match === F(I).type_match)?.name ?? F(I).type_match]), R(e, t);
						};
						a(n, (e) => {
							F(ae) ? e(i) : F(I).decision === "type" && e(o, 1);
						});
						var s = X(n, 2), c = (e) => {
							var t = bi(), n = G(t);
							let i;
							var o = X(n, 2);
							let s;
							var c = X(o, 2), l = (e) => {
								var t = _i();
								let n;
								Z(() => {
									n = A(t, 1, "btn svelte-1uaoa1p", null, n, { on: F(I)?.decision === "type" }), f(t, "aria-pressed", F(I)?.decision === "type");
								}), z("click", t, () => K(y, !F(y))), R(e, t);
							};
							a(c, (e) => {
								F(L).length && e(l);
							});
							var u = X(c, 2), d = (e) => {
								var t = vi(), n = G(t);
								n.value = n.__value = "";
								var i = X(n), o = (e) => {
									var t = ui(), n = J(t, !0), r = {};
									Z(() => {
										v(n, F(I).type_match), r !== (r = F(I).type_match) && (t.value = (t.__value = r) ?? "");
									}), R(e, t);
								}, s = W(() => F(I)?.type_match && !F(L).some((e) => e.match === F(I).type_match));
								a(i, (e) => {
									F(s) && e(o);
								});
								var c = X(i);
								E(c, 17, () => F(L), (e) => e.match, (e, t) => {
									var n = ui(), r = J(n, !0), i = {};
									Z(() => {
										v(r, F(t).name), i !== (i = F(t).match) && (n.value = (n.__value = i) ?? "");
									}), R(e, n);
								}), $(t);
								var l;
								r(t), Z(() => {
									l !== (l = F(I)?.decision === "type" ? F(I).type_match : "") && (t.value = (t.__value = l) ?? "", Be(t, l));
								}), z("change", t, fe), R(e, t);
							};
							a(u, (e) => {
								(F(y) || F(I)?.decision === "type") && e(d);
							});
							var p = X(u, 2), m = (e) => {
								var t = yi();
								z("click", t, () => de(null)), R(e, t);
							};
							a(p, (e) => {
								F(I) && e(m);
							}), $(t), Z(() => {
								i = A(n, 1, "btn svelte-1uaoa1p", null, i, { on: F(I)?.decision === "plan" }), f(n, "aria-pressed", F(I)?.decision === "plan"), s = A(o, 1, "btn svelte-1uaoa1p", null, s, { on: F(I)?.decision === "run" }), f(o, "aria-pressed", F(I)?.decision === "run");
							}), z("click", n, () => de("plan", null, F(ae)?.label ?? "the plan day")), z("click", o, () => de("run")), R(e, t);
						};
						a(s, (e) => {
							F(D).remove !== null && (F(T).needs_review || F(I)) && e(c);
						}), R(e, t);
					};
					a(ye, (e) => {
						(F(ae) || F(I)) && e(U);
					});
					var Se = X(ye, 2), Ce = (e) => {
						var t = ue(), n = H(t), r = (e) => {
							var t = Si();
							R(e, t);
						}, i = (e) => {
							var t = Ci();
							let n;
							Z(() => n = O(t, "", n, { height: `${F(d).route?.length ? 220 : 0}px` })), R(e, t);
						}, o = (e) => {
							var t = Ti(), n = H(t), r = (e) => {
								var t = ue(), n = H(t);
								{
									let e = W(() => Ue(F(d)) ? "run" : "gym");
									m(n, () => F(h).MapView, (t, n) => {
										n(t, {
											get route() {
												return F(d).route;
											},
											get kind() {
												return F(e);
											}
										});
									});
								}
								R(e, t);
							};
							a(n, (e) => {
								F(d).route?.length && e(r);
							});
							var i = X(n, 2);
							E(i, 17, () => F(N)?.list ?? [], (e) => e.label, (e, t) => {
								var n = wi(), r = H(n), i = J(r, !0), a = X(r, 2);
								m(a, () => F(h).Chart, (e, n) => {
									n(e, {
										get x() {
											return F(N).x;
										},
										get label() {
											return F(t).label;
										},
										get values() {
											return F(t).values;
										},
										get color() {
											return F(t).color;
										},
										get fmt() {
											return F(t).fmt;
										}
									});
								}), Z(() => v(i, F(t).label)), R(e, n);
							}), R(e, t);
						};
						a(n, (e) => {
							F(g) ? e(r) : F(h) ? e(o, -1) : e(i, 1);
						}), R(e, t);
					};
					a(Se, (e) => {
						(F(d).route?.length || F(N)?.list.length) && e(Ce);
					});
					var we = X(Se, 2), Te = (e) => {
						var t = Di(), n = X(H(t), 2);
						E(n, 21, () => F(P), (e) => e.zone, (e, t) => {
							var n = Ei(), r = G(n), i = G(r), a = X(i), o = J(a, !0);
							$(r);
							var s = X(r, 2), c = G(s);
							let l;
							$(s);
							var u = X(s, 2), d = J(u);
							$(n), Z(() => {
								v(i, `${F(t).zone ?? ""} `), v(o, F(t).bpm), l = O(c, "", l, { width: `${F(t).pct ?? ""}%` }), v(d, `${F(t).time ?? ""} · ${F(t).pct ?? ""}%`);
							}), R(e, n);
						}), $(n), R(e, t);
					};
					a(we, (e) => {
						F(P) && e(Te);
					});
					var Ee = X(we, 2), De = (e) => {
						var t = ki(), n = X(H(t), 2), r = G(n), i = G(r), a = X(G(i), 2), o = J(a, !0);
						ge(2), $(i), $(r);
						var s = X(r);
						E(s, 21, () => F(ee), ne, (e, t) => {
							var n = Oi(), r = G(n), i = J(r, !0), a = X(r), o = J(a, !0), s = X(a), c = J(s, !0), l = X(s), u = J(l, !0), d = X(l), f = J(d, !0);
							$(n), Z(() => {
								v(i, F(t).km), v(o, F(t).time), v(c, F(t).pace), v(u, F(t).hr), v(f, F(t).climb);
							}), R(e, n);
						}), $(s), $(n), Z(() => v(o, F(re) ? "km/h" : "Pace")), R(e, t);
					};
					a(Ee, (e) => {
						F(ee).length && e(De);
					});
					var Oe = X(Ee, 2), ke = (e) => {
						var t = Mi(), n = X(H(t), 2), r = G(n);
						E(r, 17, () => F(te).exercises, ne, (e, t) => {
							var n = ji(), r = G(n), i = X(r), o = J(i, !0), s = X(i), c = (e) => {
								var t = Ai();
								R(e, t);
							};
							a(s, (e) => {
								F(t).record && e(c);
							}), $(n), Z(() => {
								v(r, `${F(t).name ?? ""} · `), v(o, F(t).set);
							}), R(e, n);
						});
						var i = X(r, 2), o = X(G(i)), s = J(o, !0);
						$(i), $(n), Z(() => v(s, F(te).volume)), R(e, t);
					};
					a(Oe, (e) => {
						F(te) && e(ke);
					});
					var Ae = X(Oe, 2), Me = (e) => {
						var n = Fi(), r = G(n), i = (e) => {
							var n = Ni(), r = X(H(n), 2), i = X(r, 2);
							z("click", r, () => K(_, !1)), z("click", i, () => (It(t.person, F(u).key, "remove"), l.close())), R(e, n);
						}, o = (e) => {
							var t = Pi();
							let n;
							var r = J(t, !0);
							Z(() => {
								n = A(t, 1, "btn svelte-1uaoa1p", null, n, { danger: F(D).remove !== "restore" }), v(r, pe[F(D).remove]);
							}), z("click", t, me), R(e, t);
						};
						a(r, (e) => {
							F(_) ? e(i) : e(o, -1);
						}), $(n), R(e, n);
					};
					a(Ae, (e) => {
						F(D).remove && F(w)?.want !== null && e(Me);
					}), Z(() => v(s, `${F(j).date ?? ""} · ${F(j).time ?? ""} · ${F(j).duration ?? ""} `)), R(e, i);
				};
				a(s, (e) => {
					F(p) ? e(c) : F(d) ? e(x, -1) : e(b, 1);
				}), R(e, o);
			},
			$$slots: { default: !0 }
		}), (e) => l = e, () => l);
	}
	return Y(he);
}
B(["change", "click"]);
// src/lib/ui/Details.svelte
var Ri = g("<button type=\"button\" class=\"btn choose press svelte-1341oik\">Choose a plan</button>"), zi = g("<section><h2 class=\"heading svelte-1341oik\">Plan</h2> <!></section>"), Bi = g("<button type=\"button\" class=\"manage press svelte-1341oik\">+ Log</button>"), Vi = g("<button type=\"button\" class=\"manage press svelte-1341oik\">Manage</button>"), Hi = g("<p class=\"caption none svelte-1341oik\">No shoes yet.</p>"), Ui = g("<section><h2 class=\"heading svelte-1341oik\">Shoes <!></h2> <!></section> <!>", 1), Wi = g("<!> <section><h2 class=\"heading svelte-1341oik\">Activity <!></h2> <!></section> <section><h2 class=\"heading svelte-1341oik\">Badges <small class=\"svelte-1341oik\"> </small></h2> <!></section> <section><h2 class=\"heading svelte-1341oik\">Progress</h2> <!></section> <!> <!> <!> <!>", 1);
function Gi(e, n) {
	let r = tt();
	q(n, !0);
	let i = V(n, "people", 19, () => ({})), o = V(n, "connect", 3, null), s = V(n, "reviewTypes", 19, () => ({})), c = V(n, "retypeTypes", 19, () => ({})), l = W(() => pe(n.person.pbs)), u = W(() => at(n.person, n.canEdit)), d = Q(void 0), p = Q(void 0), m = Q(void 0), h = (e) => F(p).open(e), g = Q(null), _ = Q(void 0);
	async function y() {
		K(g, null), await t(), F(_)?.querySelector("button")?.focus();
	}
	var b = ue(), x = H(b), S = (e) => {
		{
			let t = W(() => F(g).reopen ?? null);
			Tr(e, {
				get person() {
					return n.id;
				},
				get current() {
					return n.person.plan;
				},
				get viewer() {
					return n.viewer;
				},
				get people() {
					return i();
				},
				get reopen() {
					return F(t);
				},
				onback: y,
				onbuild: (e, t) => K(g, {
					from: e,
					mode: t
				}, !0)
			});
		}
	}, C = (e) => {
		lr(e, {
			get from() {
				return F(g).from;
			},
			get mode() {
				return F(g).mode;
			},
			onback: () => K(g, {
				pick: !0,
				reopen: {
					id: F(g).from?.id,
					mode: F(g).mode
				}
			}, !0)
		});
	}, w = (e) => {
		var t = Wi(), i = H(t), y = (e) => {
			var t = zi(), i = G(t), o = X(i, 2), s = (e) => {
				qn(e, {
					get plan() {
						return n.person.plan;
					},
					get canEdit() {
						return n.canEdit;
					},
					onchange: () => K(g, { pick: !0 }, !0)
				});
			}, c = (e) => {
				var t = Ri();
				z("click", t, () => K(g, { pick: !0 }, !0)), R(e, t);
			};
			a(o, (e) => {
				n.person.plan ? e(s) : e(c, -1);
			}), $(t), U(t, (e) => K(_, e), () => F(_)), Z(() => {
				f(t, "aria-labelledby", `${r}-plan`), f(i, "id", `${r}-plan`);
			}), R(e, t);
		};
		a(i, (e) => {
			(n.person.plan || n.canEdit) && e(y);
		});
		var b = X(i, 2), x = G(b), S = X(G(x)), C = (e) => {
			var t = Bi();
			z("click", t, () => F(m).open()), R(e, t);
		};
		a(S, (e) => {
			n.canEdit && e(C);
		}), $(x);
		var w = X(x, 2);
		xt(w, () => n.id, (e) => {
			Cn(e, {
				get person() {
					return n.id;
				},
				get items() {
					return n.person.feed;
				},
				get records() {
					return F(l);
				},
				onopen: h
			});
		}), $(b);
		var T = X(b, 2), E = G(T), D = X(G(E)), O = J(D);
		$(E), cn(X(E, 2), { get badges() {
			return n.person.badges;
		} }), $(T);
		var k = X(T, 2), A = G(k);
		Hr(X(A, 2), {
			get person() {
				return n.person;
			},
			onopen: h
		}), $(k);
		var j = X(k, 2), M = (e) => {
			U(Rn(e, {
				get person() {
					return n.id;
				},
				get plan() {
					return n.person.plan;
				}
			}), (e) => K(m, e, !0), () => F(m));
		};
		a(j, (e) => {
			n.canEdit && e(M);
		});
		var N = X(j, 2);
		{
			let e = W(() => F(u) ? n.person.shoes : null);
			U(Li(N, {
				get person() {
					return n.id;
				},
				get feed() {
					return n.person.feed;
				},
				get viewer() {
					return n.viewer;
				},
				get shoes() {
					return F(e);
				},
				get runShoes() {
					return n.person.run_shoes;
				},
				get reviewTypes() {
					return s();
				},
				get retypeTypes() {
					return c();
				}
			}), (e) => K(p, e, !0), () => F(p));
		}
		var P = X(N, 2), ee = (e) => {
			var t = Ui(), i = H(t), o = G(i), s = X(G(o)), c = (e) => {
				var t = Vi();
				z("click", t, () => F(d).open()), R(e, t);
			};
			a(s, (e) => {
				F(u) && e(c);
			}), $(o);
			var l = X(o, 2), p = (e) => {
				Kr(e, { get shoes() {
					return n.person.shoes;
				} });
			}, m = (e) => {
				var t = Hi();
				R(e, t);
			};
			a(l, (e) => {
				n.person.shoes.length ? e(p) : e(m, -1);
			}), $(i);
			var h = X(i, 2), g = (e) => {
				U(ri(e, {
					get person() {
						return n.id;
					},
					get shoes() {
						return n.person.shoes;
					}
				}), (e) => K(d, e, !0), () => F(d));
			};
			a(h, (e) => {
				F(u) && e(g);
			}), Z(() => {
				f(i, "aria-labelledby", `${r}-shoes`), f(o, "id", `${r}-shoes`);
			}), R(e, t);
		};
		a(P, (e) => {
			(n.person.shoes?.length || F(u)) && e(ee);
		});
		var te = X(P, 2), ne = (e) => {
			tn(e, {
				get info() {
					return o();
				},
				get now() {
					return n.now;
				},
				get person() {
					return n.person;
				},
				collapsed: !0
			});
		};
		a(te, (e) => {
			o() && e(ne);
		}), Z(() => {
			f(b, "aria-labelledby", `${r}-feed`), f(x, "id", `${r}-feed`), f(T, "aria-labelledby", `${r}-badges`), f(E, "id", `${r}-badges`), v(O, `${n.person.badges.count ?? ""} unlocked`), f(k, "aria-labelledby", `${r}-pbs`), f(A, "id", `${r}-pbs`);
		}), R(e, t);
	};
	a(x, (e) => {
		F(g)?.pick ? e(S) : F(g) ? e(C, 1) : e(w, -1);
	}), R(e, b), Y();
}
B(["click"]);
// src/lib/ui/Goals.svelte
var Ki = g("<div class=\"stepper svelte-7wncvy\" role=\"group\"><span class=\"name svelte-7wncvy\" aria-hidden=\"true\"> </span> <button type=\"button\" class=\"pm press svelte-7wncvy\">−</button> <output aria-live=\"polite\" class=\"svelte-7wncvy\"> </output> <button type=\"button\" class=\"pm press svelte-7wncvy\">+</button></div>"), qi = g("<p class=\"msg\" role=\"status\"> </p>"), Ji = g("<section class=\"group glass svelte-7wncvy\"><h3 class=\"svelte-7wncvy\"> </h3> <!> <label class=\"year svelte-7wncvy\"><span class=\"name svelte-7wncvy\">Birth year</span> <input type=\"number\" inputmode=\"numeric\" min=\"1900\" placeholder=\"1990\" class=\"svelte-7wncvy\"/></label> <p class=\"caption maxhr svelte-7wncvy\"> </p></section>"), Yi = g("<label><input class=\"sr svelte-7wncvy\" type=\"radio\"/> </label>"), Xi = g("<button type=\"button\" class=\"btn save svelte-7wncvy\">Save</button>"), Zi = g("<button type=\"button\" class=\"btn\">Cancel change</button>"), Qi = g("<p class=\"caption svelte-7wncvy\"><!></p> <!> <section class=\"group glass svelte-7wncvy\"><h3 class=\"svelte-7wncvy\">Together</h3> <div class=\"seg svelte-7wncvy\" role=\"radiogroup\"></div> <p class=\"caption hint svelte-7wncvy\"> </p> <!> <label class=\"reward svelte-7wncvy\"><span class=\"name svelte-7wncvy\">Reward</span> <input type=\"text\" maxlength=\"60\" placeholder=\"Pizza night\" class=\"svelte-7wncvy\"/></label></section> <!> <!>", 1), $i = g("<h2 class=\"title svelte-7wncvy\">Goals</h2> <!>", 1);
function ea(e, t) {
	let n = tt();
	q(t, !0);
	let r = [], i = (e, n = vt, r = vt, i = vt) => {
		let a = W(() => {
			let [e, t, n] = Qe[r()];
			return {
				lo: e,
				hi: t,
				step: n
			};
		});
		var o = Ki(), s = G(o), c = J(s, !0), l = X(s, 2), u = X(l, 2), d = J(u, !0), p = X(u, 2);
		$(o), Z((e, s, u, m) => {
			f(o, "aria-label", i()), v(c, e), f(l, "aria-label", `Fewer ${s ?? ""}`), l.disabled = t.readOnly || n()[r()] <= F(a).lo, v(d, u), f(p, "aria-label", `More ${m ?? ""}`), p.disabled = t.readOnly || n()[r()] >= F(a).hi;
		}, [
			() => i().split(",")[0],
			() => g(i()),
			() => _(r(), n()[r()]),
			() => g(i())
		]), z("click", l, () => n()[r()] = he(r(), n()[r()] - F(a).step)), z("click", p, () => n()[r()] = he(r(), n()[r()] + F(a).step)), R(e, o);
	}, o = Q(null), s = Q(null), u = Q(null), d = Q(!1);
	Ne(() => {
		ie("settings").then((e) => {
			K(o, e, !0), K(u, l(e, t.people), !0);
		}, (e) => K(s, e, !0));
	});
	let p = {
		runs: "Runs per week",
		workouts: "Workouts per week",
		active_days: "Active days per week",
		steps: "Steps for an active day"
	}, m = [
		{
			mode: "own",
			label: "Own",
			hint: "Met when you both make your own goals."
		},
		{
			mode: "together",
			label: "Together",
			hint: "Your own goals, plus workouts done together."
		},
		{
			mode: "team",
			label: "Team",
			hint: "Your runs, workouts and active days added up."
		}
	], h = {
		together: "Workouts together per week",
		team: "Team points per week"
	}, g = (e) => e[0].toLowerCase() + e.slice(1), _ = (e, t) => e === "steps" ? t.toLocaleString("en-US") : String(t);
	async function y() {
		K(d, !0);
		let e = await Pt(Fe(F(u)), t.people, F(o).week_start);
		K(d, !1), e && t.onsaved();
	}
	async function b() {
		K(d, !0);
		let e = await Ft();
		K(d, !1), e && t.onsaved();
	}
	var x = $i(), C = X(H(x), 2), w = (e) => {
		var t = qi(), n = J(t, !0);
		Z(() => v(n, F(s) ? F(s).status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant" : "Loading…")), R(e, t);
	}, T = (e) => {
		var s = Qi(), l = H(s), g = G(l), _ = (e) => {
			var t = S();
			Z((e) => v(t, `New goals from Monday ${e ?? ""} are saved`), [() => Ce(F(o).pending.from)]), R(e, t);
		}, x = (e) => {
			var t = S();
			Z((e, n) => v(t, `Changes apply from Monday ${e ?? ""} (week ${n ?? ""})`), [() => Ce(F(o).applies_from), () => ze(F(o).applies_from)]), R(e, t);
		}, C = (e) => {
			var t = S();
			Z((e) => v(t, `Applies from this week (week ${e ?? ""})`), [() => ze(F(o).week_start)]), R(e, t);
		};
		a(g, (e) => {
			F(o).pending ? e(_) : F(o).applies_from > F(o).week_start ? e(x, 1) : e(C, -1);
		}), $(l);
		var w = X(l, 2);
		E(w, 16, () => Object.keys(F(u).people), (e) => e, (e, r) => {
			let a = W(() => t.people[r]?.name ?? r);
			var o = Ji(), s = G(o), c = J(s, !0), l = X(s, 2);
			E(l, 16, () => Ge, (e) => e, (e, t) => {
				i(e, () => F(u).people[r], () => t, () => `${p[t]}, ${F(a)}`);
			});
			var d = X(l, 2), m = X(G(d), 2);
			L(m), $(d);
			var h = X(d, 2), g = J(h, !0);
			$(o), Z((e, i) => {
				f(o, "aria-labelledby", `${n}-${r ?? ""}`), f(s, "id", `${n}-${r ?? ""}`), v(c, F(a)), f(m, "max", e), m.disabled = t.readOnly, v(g, i);
			}, [() => (/* @__PURE__ */ new Date()).getFullYear(), () => se(t.people[r]?.max_hr)]), mt(m, () => F(u).profiles[r].birth_year, (e) => F(u).profiles[r].birth_year = e), R(e, o);
		});
		var T = X(w, 2), D = G(T), O = X(D, 2);
		E(O, 21, () => m, (e) => e.mode, (e, i) => {
			var a = Yi();
			let o;
			var s = G(a);
			L(s);
			var l, d = X(s, 1, !0);
			$(a), Z(() => {
				o = A(a, 1, "svelte-7wncvy", null, o, { on: F(u).couple.mode === F(i).mode }), f(s, "name", `${n}-mode`), s.disabled = t.readOnly, l !== (l = F(i).mode) && (s.value = (s.__value = l) ?? ""), v(d, F(i).label);
			}), c(r, [], s, () => (F(i).mode, F(u).couple.mode), (e) => F(u).couple.mode = e), R(e, a);
		}), $(O);
		var k = X(O, 2), j = J(k, !0), M = X(k, 2), N = (e) => {
			i(e, () => F(u).couple, () => F(u).couple.mode, () => h[F(u).couple.mode]);
		};
		a(M, (e) => {
			h[F(u).couple.mode] && e(N);
		});
		var P = X(M, 2), ee = X(G(P), 2);
		L(ee), $(P), $(T);
		var te = X(T, 2), ne = (e) => {
			var t = Xi();
			Z(() => t.disabled = F(d)), z("click", t, y), R(e, t);
		};
		a(te, (e) => {
			t.readOnly || e(ne);
		});
		var re = X(te, 2), ie = (e) => {
			var t = Zi();
			Z(() => t.disabled = F(d)), z("click", t, b), R(e, t);
		};
		a(re, (e) => {
			!t.readOnly && F(o).pending && e(ie);
		}), Z((e) => {
			f(T, "aria-labelledby", `${n}-couple`), f(D, "id", `${n}-couple`), f(O, "aria-labelledby", `${n}-couple`), v(j, e), ee.disabled = t.readOnly;
		}, [() => m.find((e) => e.mode === F(u).couple.mode).hint]), mt(ee, () => F(u).couple.reward, (e) => F(u).couple.reward = e), R(e, s);
	};
	a(C, (e) => {
		F(u) ? e(T, -1) : e(w);
	}), R(e, x), Y();
}
B(["click"]);
// src/lib/ui/Header.svelte
var ta = g("<button type=\"button\" class=\"back press svelte-16l0jix\"><span aria-hidden=\"true\" class=\"svelte-16l0jix\">‹</span> Back</button>"), na = w("<svg class=\"brand svelte-16l0jix\" viewBox=\"0 0 100 100\" aria-hidden=\"true\"><defs><linearGradient id=\"hdr-brand\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFB340\"></stop><stop offset=\"1\" stop-color=\"#FF453A\"></stop></linearGradient></defs><rect width=\"100\" height=\"100\" rx=\"22.4\" fill=\"url(#hdr-brand)\"></rect><path d=\"M50 20 L80 45 V80 H20 V45 Z\" fill=\"#FFF\" stroke=\"#FFF\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><path d=\"M50 42 C55 49 63 55 63 65.5 a13 13 0 0 1 -26 0 C37 58 42 53 45.5 49 C46 53.5 48 56.5 51 57.5 C49.5 52 49 47 50 42 Z\" fill=\"#FF6B2C\"></path></svg>"), ra = g("<button type=\"button\" class=\"action press svelte-16l0jix\"> </button>"), ia = g("<header><div class=\"in svelte-16l0jix\"><!> <div class=\"row svelte-16l0jix\"><h1 class=\"svelte-16l0jix\"><!> </h1> <!></div> <p class=\"svelte-16l0jix\"> </p></div></header>");
function aa(e, t) {
	let n = V(t, "subtitle", 3, ""), r = V(t, "actionLabel", 3, ""), i = V(t, "brand", 3, !1), o = Q(0);
	var s = ia();
	let c;
	var l = G(s), u = G(l), d = (e) => {
		var n = ta();
		z("click", n, function(...e) {
			t.onback?.apply(this, e);
		}), R(e, n);
	};
	a(u, (e) => {
		t.onback && e(d);
	});
	var f = X(u, 2), p = G(f), m = G(p), h = (e) => {
		var t = na();
		R(e, t);
	};
	a(m, (e) => {
		i() && e(h);
	});
	var g = X(m);
	$(p);
	var _ = X(p, 2), y = (e) => {
		var n = ra(), i = J(n, !0);
		Z(() => v(i, r())), z("click", n, function(...e) {
			t.onaction?.apply(this, e);
		}), R(e, n);
	};
	a(_, (e) => {
		t.onaction && e(y);
	}), $(f);
	var b = X(f, 2), x = J(b, !0);
	$(l), $(s), Z(() => {
		c = A(s, 1, "svelte-16l0jix", null, c, { scrolled: F(o) > 0 }), v(g, ` ${t.title ?? ""}`), v(x, n() || "\xA0");
	}), yt("y", () => F(o), (e) => K(o, e, !0)), R(e, s);
}
B(["click"]);
// src/lib/motion.js
function oa(e, { onFrame: t, onSettle: n, snap: r = {
	distance: .5,
	speed: .5
}, frame: i = requestAnimationFrame, cancel: a = cancelAnimationFrame, now: o = performance.now.bind(performance) }) {
	let s = null, c = 0, l = () => {
		c++, s !== null && a(s), s = null;
	};
	return {
		get running() {
			return s !== null;
		},
		stop: l,
		to(a, u) {
			l(), e.set(a, { velocity: u });
			let d = c, f = 0, p = (a = o()) => {
				s = null;
				let l = e.step(Math.min((a - (f || a - 16)) / 1e3, .05));
				f = a, !l && Math.abs(e.value - e.target) < r.distance && Math.abs(e.velocity) < r.speed && (Object.assign(e, {
					value: e.target,
					velocity: 0
				}), l = !0), t(e.value), d === c && (l ? n?.() : s = i(p));
			};
			s = i(p);
		}
	};
}
var sa = (e) => parseFloat(e) * (e.trim().endsWith("ms") ? 1 : 1e3), ca = (e) => sa(getComputedStyle(document.documentElement).getPropertyValue(e));
// src/lib/spring.js
function la({ value: e = 0, response: t = .35, damping: n = 1 } = {}) {
	let r = (2 * Math.PI / t) ** 2, i = 4 * Math.PI * n / t, a = {
		value: e,
		velocity: 0,
		target: e,
		set(e, { velocity: t } = {}) {
			a.target = e, t != null && (a.velocity = t);
		},
		step(e) {
			for (let t = e; t > 0;) {
				let e = Math.min(t, .004);
				a.velocity += (-r * (a.value - a.target) - i * a.velocity) * e, a.value += a.velocity * e, t -= e;
			}
			return Math.abs(a.value - a.target) < .5 && Math.abs(a.velocity) < .5 && (a.value = a.target, a.velocity = 0, !0);
		}
	};
	return a;
}
// src/lib/ui/Rings.svelte
var ua = w("<circle class=\"track svelte-1a5ed6t\"></circle><circle class=\"svelte-1a5ed6t\"></circle>", 1), da = w("<svg aria-hidden=\"true\" class=\"svelte-1a5ed6t\"></svg>");
function fa(e, t) {
	q(t, !0);
	let n = V(t, "size", 3, 88), r = [
		"run",
		"gym",
		"bonus"
	], i = 1e3, a = Q(Se(ot.reducedMotion ? i : 0)), o = W(() => n() * .11), s = W(() => t.fractions.map((e, t) => {
		let s = n() / 2 - F(o) / 2 - t * F(o) * 1.3, c = 2 * Math.PI * s;
		return {
			kind: r[t],
			r: s,
			c,
			len: c * e * F(a) / i
		};
	}));
	Ne(() => {
		if (F(a) === i) return;
		let e = oa(la({
			value: 0,
			response: .35,
			damping: 1
		}), { onFrame: (e) => K(a, e, !0) });
		return e.to(i), e.stop;
	});
	var c = da();
	let l;
	E(c, 21, () => F(s), (e) => e.kind, (e, t) => {
		var r = ua(), i = H(r);
		let a;
		var s = X(i);
		let c;
		Z(() => {
			f(i, "cx", n() / 2), f(i, "cy", n() / 2), f(i, "r", F(t).r), f(i, "stroke-width", F(o)), a = O(i, "", a, { stroke: `var(--${F(t).kind ?? ""})` }), f(s, "cx", n() / 2), f(s, "cy", n() / 2), f(s, "r", F(t).r), f(s, "stroke-width", F(o)), f(s, "stroke-dasharray", `${F(t).len ?? ""} ${F(t).c ?? ""}`), f(s, "opacity", +(F(t).len > .01)), f(s, "transform", `rotate(-90 ${n() / 2} ${n() / 2})`), c = O(s, "", c, { stroke: `var(--${F(t).kind ?? ""})` });
		}), R(e, r);
	}), $(c), Z(() => {
		f(c, "viewBox", `0 0 ${n() ?? ""} ${n() ?? ""}`), l = O(c, "", l, { width: `${n() / 16}rem` });
	}), R(e, c), Y();
}
// src/lib/ui/PersonTile.svelte
var pa = g("<span class=\"star small svelte-1handop\" aria-hidden=\"true\">⭐</span>"), ma = g("<span class=\"rings svelte-1handop\"><!> <!></span> <span class=\"sr\"> </span>", 1), ha = g("<span class=\"streak svelte-1handop\"> </span>"), ga = g("<span class=\"chev svelte-1handop\" aria-hidden=\"true\">›</span>"), _a = g("<span class=\"star svelte-1handop\" aria-hidden=\"true\">⭐</span>"), va = g("<span class=\"stat svelte-1handop\"><span class=\"k svelte-1handop\"><i class=\"svelte-1handop\"></i> </span> <span class=\"v svelte-1handop\"> <small class=\"svelte-1handop\"> </small></span></span>"), ya = g("<span class=\"steps svelte-1handop\"> </span>"), ba = g("<span class=\"body svelte-1handop\"><span class=\"rings svelte-1handop\"><!> <!></span> <span class=\"stats svelte-1handop\"></span></span> <!> <span class=\"xp svelte-1handop\"><span class=\"bar svelte-1handop\"><i class=\"svelte-1handop\"></i></span> <span class=\"caption svelte-1handop\"> </span></span>", 1), xa = g("<button type=\"button\" class=\"hit svelte-1handop\"></button>"), Sa = g("<article><div><span class=\"head svelte-1handop\"><span class=\"avatar svelte-1handop\" aria-hidden=\"true\"> </span> <span class=\"who svelte-1handop\"><span class=\"name svelte-1handop\"> </span> <span class=\"lvl svelte-1handop\"> </span></span> <!> <!></span> <!></div> <!></article>");
function Ca(t, n) {
	q(n, !0);
	let r = V(n, "index", 3, 0), i = V(n, "compact", 3, !1), o = [
		["#30D158", "#0A84FF"],
		["#FF9F0A", "#FF375F"],
		["#64D2FF", "#5E5CE6"],
		["#FFD60A", "#FF9F0A"]
	], s = W(() => o[r() % o.length]), c = W(() => be(F(s), 2)), l = W(() => F(c)[0]), u = W(() => F(c)[1]), d = W(() => N(n.person)), p = W(() => n.person.week), m = [
		{
			kind: "run",
			label: "Runs"
		},
		{
			kind: "gym",
			label: "Workouts"
		},
		{
			kind: "bonus",
			label: "Active days"
		}
	], h = W(() => m.map((e, t) => ({
		...e,
		n: re(F(p))[t],
		of: I(F(p))[t]
	}))), g = W(() => lt(n.person.steps_today, F(p).goal.steps)), _ = W(() => [
		`Level ${F(d).level}`,
		i() ? `🔥 ${n.person.streak} wk` : `${n.person.xp.toLocaleString()} XP`,
		F(p).paused && "Week paused",
		F(p).goal_pending && "New goals pending"
	].filter(Boolean).join(" · ")), y = W(() => `${n.person.name}, level ${F(d).level}. This week ${F(h).map((e) => `${e.label.toLowerCase()} ${e.n} of ${e.of}`).join(", ")}. ${F(p).goal_pending ? "New goals pending. " : ""}${F(p).bonus ? "Weekly bonus earned. " : ""}${F(g) ? F(g).replace("👟 ", "") + ". " : ""}Streak ${n.person.streak} weeks.`);
	var b = Sa();
	let x;
	var S = G(b), C = G(S), w = G(C);
	let T;
	var D = J(w, !0), k = X(w, 2), j = G(k), M = J(j, !0), P = X(j, 2), ee = J(P, !0);
	$(k);
	var te = X(k, 2), ne = (t) => {
		var n = ma(), r = H(n), i = G(r);
		{
			let t = W(() => e(F(p)));
			fa(i, {
				get fractions() {
					return F(t);
				},
				size: 44
			});
		}
		var o = X(i, 2), s = (e) => {
			var t = pa();
			R(e, t);
		};
		a(o, (e) => {
			F(p).bonus && e(s);
		}), $(r);
		var c = X(r, 2), l = J(c, !0);
		Z(() => v(l, F(y))), R(t, n);
	}, ie = (e) => {
		var t = ha(), r = J(t);
		Z(() => v(r, `🔥 ${n.person.streak ?? ""} wk`)), R(e, t);
	};
	a(te, (e) => {
		i() ? e(ne) : e(ie, -1);
	});
	var ae = X(te, 2), L = (e) => {
		var t = ga();
		R(e, t);
	};
	a(ae, (e) => {
		n.onopen && e(L);
	}), $(C);
	var oe = X(C, 2), se = (t) => {
		var n = ba(), r = H(n), i = G(r), o = G(i);
		{
			let t = W(() => e(F(p))), n = W(() => ot.wide ? 112 : 88);
			fa(o, {
				get fractions() {
					return F(t);
				},
				get size() {
					return F(n);
				}
			});
		}
		var s = X(o, 2), c = (e) => {
			var t = _a();
			R(e, t);
		};
		a(s, (e) => {
			F(p).bonus && e(c);
		}), $(i);
		var l = X(i, 2);
		E(l, 21, () => F(h), (e) => e.kind, (e, t) => {
			var n = va(), r = G(n), i = G(r);
			let a;
			var o = X(i, 1, !0);
			$(r);
			var s = X(r, 2), c = G(s, !0), l = X(c), u = J(l);
			$(s), $(n), Z(() => {
				a = O(i, "", a, { background: `var(--${F(t).kind ?? ""})` }), v(o, F(t).label), v(c, F(t).n), v(u, `/${F(t).of ?? ""}`);
			}), R(e, n);
		}), $(l), $(r);
		var u = X(r, 2), f = (e) => {
			var t = ya(), n = J(t, !0);
			Z(() => v(n, F(g))), R(e, t);
		};
		a(u, (e) => {
			F(g) && e(f);
		});
		var m = X(u, 2), _ = G(m), y = G(_);
		let b;
		$(_);
		var x = X(_, 2), S = J(x);
		$(m), Z((e, t) => {
			b = O(y, "", b, { width: `${F(d).frac * 100}%` }), v(S, `${e ?? ""} of ${t ?? ""} XP to level ${F(d).level + 1}`);
		}, [() => F(d).into.toLocaleString(), () => F(d).span.toLocaleString()]), R(t, n);
	};
	a(oe, (e) => {
		i() || e(se);
	}), $(S);
	var ce = X(S, 2), le = (e) => {
		var t = xa();
		Z(() => f(t, "aria-label", F(y))), z("click", t, function(...e) {
			n.onopen?.apply(this, e);
		}), R(e, t);
	};
	a(ce, (e) => {
		n.onopen && e(le);
	}), $(b), Z((e) => {
		x = A(b, 1, "tile glass svelte-1handop", null, x, {
			compact: i(),
			opens: n.onopen
		}), f(S, "aria-hidden", n.onopen ? "true" : void 0), T = O(w, "", T, {
			"--a1": F(l),
			"--a2": F(u)
		}), v(D, e), v(M, n.person.name), v(ee, F(_));
	}, [() => n.person.name.slice(0, 1)]), R(t, b), Y();
}
B(["click"]);
// src/lib/ui/Sheet.svelte
var wa = g("<button type=\"button\" class=\"back press svelte-185xwm9\"><span aria-hidden=\"true\" class=\"svelte-185xwm9\">‹</span> Back</button>"), Ta = g("<div aria-hidden=\"true\"></div> <div role=\"dialog\" aria-modal=\"true\"><div class=\"grab svelte-185xwm9\"><span class=\"handle svelte-185xwm9\" aria-hidden=\"true\"></span> <div class=\"bar svelte-185xwm9\"><!> <button type=\"button\" class=\"close press svelte-185xwm9\" aria-label=\"Close\">✕</button></div></div> <div class=\"body svelte-185xwm9\"><!></div></div>", 1);
function Ea(e, t) {
	q(t, !0);
	let n = V(t, "from", 3, null), r = 1e3, i = ot.reducedMotion, o = Q(Se(i ? r : 0)), s = Q(0), c = Q(1), l = Q(!1), u = Q("50% 100%"), d, p, m = !1, h = null, g = W(() => i ? +F(l) : Math.min(1, F(o) / 500)), _ = W(() => i ? 1 : .5 + .5 * F(o) / r), v = () => {
		m && (F(o) === 0 || F(s) >= F(c)) && (m = !1, t.onclose());
	};
	function y(e) {
		let t, n;
		return {
			stop: () => n?.stop(),
			to(r, i, { velocity: a = n?.running ? t.velocity : 0, damping: o = 1, response: s = .35 } = {}) {
				n?.stop(), t = la({
					value: r,
					damping: o,
					response: s
				}), n = oa(t, {
					onFrame: e,
					onSettle: v
				}), n.to(i, a);
			}
		};
	}
	let x = y((e) => K(o, e, !0)), S = y((e) => K(s, e, !0));
	function C() {
		m || h || (m = !0, i ? (K(l, !1), setTimeout(t.onclose, ca("--fade"))) : x.to(F(o), 0, { response: .3 }));
	}
	function w(e) {
		e.button > 0 || e.target.closest("button") || (e.currentTarget.setPointerCapture(e.pointerId), x.stop(), S.stop(), m = !1, h = {
			from: F(s),
			start: e.clientY,
			samples: [{
				t: e.timeStamp,
				x: e.clientY
			}]
		});
	}
	function T(e) {
		if (!h) return;
		let t = h.from + e.clientY - h.start;
		K(s, t < 0 ? -Dn(-t, F(c)) : t, !0), h.samples.push({
			t: e.timeStamp,
			x: e.clientY
		}), h.samples.length > 8 && h.samples.shift();
	}
	function E(e) {
		if (!h) return;
		let t = e.type === "pointercancel" ? [] : [{
			t: e.timeStamp,
			x: e.clientY
		}], n = En([...h.samples, ...t].filter((t) => e.timeStamp - t.t <= 100));
		h = null, Tn(F(s), n, F(c)) ? i ? C() : (m = !0, S.to(F(s), F(c), {
			velocity: n,
			response: .3
		})) : i ? K(s, 0) : (S.to(F(s), 0, {
			velocity: n,
			damping: .8,
			response: .3
		}), F(o) < r && x.to(F(o), r));
	}
	Ne(() => {
		if (n()) {
			let e = n().getBoundingClientRect();
			K(u, `${e.left + e.width / 2 - d.offsetLeft}px ${e.top + e.height / 2 - d.offsetTop}px`);
		}
		p.focus({ preventScroll: !0 });
		let e = document.documentElement;
		return e.style.overflow = "hidden", i ? requestAnimationFrame(() => K(l, !0)) : x.to(0, r), () => {
			x.stop(), S.stop(), e.style.overflow = "";
		};
	});
	var D = { close: C }, k = Ta();
	me("keydown", nt, (e) => e.key === "Escape" && !document.querySelector("dialog[open]") && C());
	var j = H(k);
	let M, N;
	var P = X(j, 2);
	let ee, te;
	var ne = G(P), re = X(G(ne), 2), ie = G(re), ae = (e) => {
		var n = wa();
		z("click", n, function(...e) {
			t.onback?.apply(this, e);
		}), R(e, n);
	};
	a(ie, (e) => {
		t.onback && e(ae);
	});
	var I = X(ie, 2);
	U(I, (e) => p = e, () => p), $(re), $(ne);
	var L = X(ne, 2), oe = G(L);
	return b(oe, () => t.children), $(L), $(P), U(P, (e) => d = e, () => d), Z((e) => {
		M = A(j, 1, "scrim svelte-185xwm9", null, M, { fade: i }), N = O(j, "", N, { opacity: e }), ee = A(P, 1, "sheet svelte-185xwm9", null, ee, { fade: i }), f(P, "aria-label", t.label), te = O(P, "", te, {
			opacity: F(g),
			transform: `translate3d(0, ${F(s) ?? ""}px, 0) scale(${F(_) ?? ""})`,
			"transform-origin": F(u)
		});
	}, [() => F(g) * Math.min(1, Math.max(0, 1 - F(s) / F(c)))]), z("click", j, C), z("pointerdown", ne, w), z("pointermove", ne, T), z("pointerup", ne, E), me("pointercancel", ne, E), z("click", I, C), gt(P, "offsetHeight", (e) => K(c, e)), R(e, k), Y(D);
}
B([
	"click",
	"pointerdown",
	"pointermove",
	"pointerup"
]);
// src/lib/ui/Status.svelte
var Da = g("<p class=\"warn card svelte-9nj5u4\" role=\"alert\"><b>Scoring config has an error.</b> </p>"), Oa = g("<p class=\"warn card svelte-9nj5u4\" role=\"alert\"><b>Goal settings have an error.</b> </p>"), ka = g("<p class=\"caption stale svelte-9nj5u4\"> </p>"), Aa = g("<!> <!> <!>", 1);
function ja(e, t) {
	q(t, !0);
	let n = W(() => t.scoredAt ? We(t.scoredAt, t.now) : null);
	var r = Aa(), i = H(r), o = (e) => {
		var n = Da(), r = X(G(n));
		$(n), Z(() => v(r, ` fitbridge keeps the last valid one. ${t.configError ?? ""}`)), R(e, n);
	};
	a(i, (e) => {
		t.configError && e(o);
	});
	var s = X(i, 2), c = (e) => {
		var n = Oa(), r = X(G(n));
		$(n), Z(() => v(r, ` fitbridge keeps the last valid ones. ${t.settingsError ?? ""}`)), R(e, n);
	};
	a(s, (e) => {
		t.settingsError && e(c);
	});
	var l = X(s, 2), u = (e) => {
		var t = ka(), r = J(t, !0);
		Z(() => v(r, F(n))), R(e, t);
	};
	a(l, (e) => {
		F(n) && e(u);
	}), R(e, r), Y();
}
// node_modules/svelte/src/internal/flags/legacy.js
Me();
// src/lib/ui/Toast.svelte
var Ma = g("<button type=\"button\" class=\"press svelte-1fk2ial\">Undo</button>"), Na = g("<span> </span> <!>", 1), Pa = g("<div role=\"status\" aria-live=\"polite\"><!></div>");
function Fa(e, t) {
	q(t, !1);
	function n() {
		let e = Tt.undo;
		Object.assign(Tt, {
			on: !1,
			undo: null
		}), e();
	}
	dt();
	var r = Pa();
	let i;
	var o = G(r), s = (e) => {
		var t = Na(), r = H(t), i = J(r, !0), o = X(r, 2), s = (e) => {
			var t = Ma();
			z("click", t, n), R(e, t);
		};
		a(o, (e) => {
			Tt.undo && e(s);
		}), Z(() => v(i, Tt.text)), R(e, t);
	};
	a(o, (e) => {
		Tt.on && e(s);
	}), $(r), Z(() => i = A(r, 1, "toast svelte-1fk2ial", null, i, { on: Tt.on })), R(e, r), Y();
}
B(["click"]);
// src/lib/ui/Together.svelte
var Ia = g("<p class=\"progress svelte-1tya3no\"> </p>"), La = g("<p> </p>"), Ra = g("<div><dt class=\"svelte-1tya3no\"> </dt><dd class=\"svelte-1tya3no\"> <small class=\"svelte-1tya3no\"> </small></dd></div>"), za = g("<section class=\"together glass svelte-1tya3no\" aria-labelledby=\"together-title\"><h2 id=\"together-title\" class=\"svelte-1tya3no\">Together</h2> <!> <!> <dl class=\"svelte-1tya3no\"></dl></section>");
function Ba(e, t) {
	q(t, !0);
	let n = W(() => t.group.week ? Ae(t.group.week, t.people) : ""), r = W(() => t.group.week ? ee(t.group.week) : null), i = W(() => [
		{
			v: `🔥 ${t.group.streak}`,
			unit: " wk",
			k: "Couple streak"
		},
		{
			v: String(t.group.month_joint),
			unit: "",
			k: "Joint this month"
		},
		{
			v: t.group.km_together.toFixed(1),
			unit: " km",
			k: "Distance"
		}
	]);
	var o = za(), s = X(G(o), 2), c = (e) => {
		var t = Ia(), r = J(t, !0);
		Z(() => v(r, F(n))), R(e, t);
	};
	a(s, (e) => {
		F(n) && e(c);
	});
	var l = X(s, 2), u = (e) => {
		var n = La();
		let i;
		var a = J(n, !0);
		Z(() => {
			i = A(n, 1, "reward svelte-1tya3no", null, i, { met: t.group.week.met }), v(a, F(r));
		}), R(e, n);
	};
	a(l, (e) => {
		F(r) && e(u);
	});
	var d = X(l, 2);
	E(d, 21, () => F(i), (e) => e.k, (e, t) => {
		var n = Ra(), r = G(n), i = J(r, !0), a = X(r), o = G(a, !0), s = X(o), c = J(s, !0);
		$(a), $(n), Z(() => {
			v(i, F(t).k), v(o, F(t).v), v(c, F(t).unit);
		}), R(e, n);
	}), $(d), $(o), R(e, o), Y();
}
// src/App.svelte
var Va = g("<p class=\"msg svelte-1n46o8q\" role=\"status\"> </p>"), Ha = g("<div class=\"tiles svelte-1n46o8q\" aria-hidden=\"true\"><div class=\"tile skeleton glass svelte-1n46o8q\"></div> <div class=\"tile skeleton glass svelte-1n46o8q\"></div></div> <!>", 1), Ua = g("<div class=\"tiles compact svelte-1n46o8q\"></div>"), Wa = g("<!> <!>", 1), Ga = g("<div class=\"tiles svelte-1n46o8q\"></div>"), Ka = g("<!> <!> <!> <!> <!>", 1), qa = g("<div><!> <main class=\"svelte-1n46o8q\"><!></main></div> <!> <!>", 1);
function Ja(e, n) {
	q(n, !0);
	let r = (() => {
		try {
			return window.parent.location.search === void 0 ? window : window.parent;
		} catch {
			return window;
		}
	})(), i = new URLSearchParams(r.location.search), o = i.get("person"), s = /^\/(?!\/)/.test(i.get("back") ?? "") ? i.get("back") : null, c = s && (() => {
		r.history.pushState(null, "", s), r.dispatchEvent(new Event("location-changed"));
	}), l = Q(null), u = (e) => (t) => K(l, {
		id: e,
		from: t.currentTarget
	}, !0), d = Q(null), f = Q(void 0);
	async function p() {
		let e = F(l)?.from ?? F(d)?.from;
		K(l, K(d, null), !0), await t(), e?.focus({ preventScroll: !0 });
	}
	let m = Q(null), h = Q(null), g = Q(Se(/* @__PURE__ */ new Date())), _ = Se({}), y;
	async function b() {
		if (clearTimeout(y), !document.hidden) {
			try {
				K(m, await ie("scores"), !0), K(h, null), Mt(F(m).people), o && Object.hasOwn(F(m).people, o) && o !== k(F(m).viewer, F(m).people).self && K(l, {
					id: o,
					from: null
				}, !0), o = null;
			} catch (e) {
				K(h, e, !0);
			}
			K(g, /* @__PURE__ */ new Date(), !0), F(m) && x(F(m)), clearTimeout(y), y = setTimeout(b, F(m) ? 6e4 : 3e4);
		}
	}
	let x = (e) => ut(e.viewer, e.people).forEach((e) => ie(`connect?person=${encodeURIComponent(e)}`).then((t) => {
		_[e] = t;
	}, () => {
		delete _[e];
	}));
	Je(() => {
		b();
		let e = () => document.hidden || b();
		return document.addEventListener("visibilitychange", e), () => {
			clearTimeout(y), document.removeEventListener("visibilitychange", e);
		};
	}), Je(() => {
		Dt.n && b();
	});
	let S = W(() => Ie(F(m)?.people ?? {}, Et.entry)), C = W(() => Object.keys(F(S))), w = W(() => k(F(m)?.viewer ?? {}, F(S))), T = W(() => F(S)[F(w).self ?? F(C)[0]]?.week), D = (e) => !!F(m)?.viewer?.can_edit?.includes(e), O = W(() => !!F(w).self && _t(F(S)[F(w).self], _[F(w).self])), A = W(() => !!F(l) && Object.hasOwn(F(S), F(l).id) || !!F(d) && !!F(m));
	var j = qa(), M = H(j), N = G(M);
	{
		let e = W(() => F(T) ? Ke(F(T)) : ""), t = W(() => F(m) ? (e) => K(d, { from: e.currentTarget }, !0) : void 0);
		aa(N, {
			title: "Training",
			brand: !0,
			get subtitle() {
				return F(e);
			},
			get onback() {
				return c;
			},
			actionLabel: "Goals",
			get onaction() {
				return F(t);
			}
		});
	}
	var P = X(N, 2), ee = G(P), te = (e) => {
		var t = Ha(), n = X(H(t), 2), r = (e) => {
			var t = Va(), n = J(t, !0);
			Z(() => v(n, F(h).status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant")), R(e, t);
		};
		a(n, (e) => {
			F(h) && e(r);
		}), R(e, t);
	}, ne = (e) => {
		var t = Ka(), n = H(t);
		ja(n, {
			get scoredAt() {
				return F(m).scored_at;
			},
			get configError() {
				return F(m).config_error;
			},
			get settingsError() {
				return F(m).settings_error;
			},
			get now() {
				return F(g);
			}
		});
		var r = X(n, 2), i = (e) => {
			tn(e, {
				get info() {
					return _[F(w).self];
				},
				get now() {
					return F(g);
				},
				get person() {
					return F(S)[F(w).self];
				}
			});
		};
		a(r, (e) => {
			F(O) && e(i);
		});
		var o = X(r, 2), s = (e) => {
			var t = Wa(), n = H(t), r = (e) => {
				var t = Ua();
				E(t, 20, () => F(w).others, (e) => e, (e, t) => {
					{
						let n = W(() => F(C).indexOf(t)), r = W(() => u(t));
						Ca(e, {
							get person() {
								return F(S)[t];
							},
							get index() {
								return F(n);
							},
							compact: !0,
							get onopen() {
								return F(r);
							}
						});
					}
				}), $(t), R(e, t);
			};
			a(n, (e) => {
				F(w).others.length && e(r);
			});
			var i = X(n, 2);
			{
				let e = W(() => F(C).indexOf(F(w).self));
				Ca(i, {
					get person() {
						return F(S)[F(w).self];
					},
					get index() {
						return F(e);
					}
				});
			}
			R(e, t);
		}, c = (e) => {
			var t = Ga();
			E(t, 20, () => F(w).others, (e) => e, (e, t) => {
				{
					let n = W(() => F(C).indexOf(t)), r = W(() => u(t));
					Ca(e, {
						get person() {
							return F(S)[t];
						},
						get index() {
							return F(n);
						},
						get onopen() {
							return F(r);
						}
					});
				}
			}), $(t), R(e, t);
		};
		a(o, (e) => {
			F(w).self ? e(s) : e(c, -1);
		});
		var l = X(o, 2), d = (e) => {
			Ba(e, {
				get group() {
					return F(m).group;
				},
				get people() {
					return F(S);
				}
			});
		};
		a(l, (e) => {
			F(m).group && e(d);
		});
		var f = X(l, 2), p = (e) => {
			{
				let t = W(() => D(F(w).self)), n = W(() => F(O) ? null : _[F(w).self]);
				Gi(e, {
					get id() {
						return F(w).self;
					},
					get person() {
						return F(S)[F(w).self];
					},
					get canEdit() {
						return F(t);
					},
					get viewer() {
						return F(m).viewer;
					},
					get people() {
						return F(S);
					},
					get reviewTypes() {
						return F(m).review_types;
					},
					get retypeTypes() {
						return F(m).retype_types;
					},
					get connect() {
						return F(n);
					},
					get now() {
						return F(g);
					}
				});
			}
		};
		a(f, (e) => {
			F(w).self && e(p);
		}), R(e, t);
	};
	a(ee, (e) => {
		F(m) ? e(ne, -1) : e(te);
	}), $(P), $(M);
	var re = X(M, 2), ae = (e) => {
		U(Ea(e, {
			label: "Goals",
			get from() {
				return F(d).from;
			},
			onclose: p,
			get onback() {
				return c;
			},
			children: (e, t) => {
				{
					let t = W(() => !F(w).self);
					ea(e, {
						get people() {
							return F(m).people;
						},
						get readOnly() {
							return F(t);
						},
						onsaved: () => F(f)?.close()
					});
				}
			},
			$$slots: { default: !0 }
		}), (e) => K(f, e, !0), () => F(f));
	}, I = (e) => {
		Ea(e, {
			get label() {
				return `${F(S)[F(l).id].name ?? ""}'s details`;
			},
			get from() {
				return F(l).from;
			},
			onclose: p,
			get onback() {
				return c;
			},
			children: (e, t) => {
				var n = Wa(), r = H(n);
				{
					let e = W(() => F(C).indexOf(F(l).id));
					Ca(r, {
						get person() {
							return F(S)[F(l).id];
						},
						get index() {
							return F(e);
						}
					});
				}
				var i = X(r, 2);
				{
					let e = W(() => D(F(l).id));
					Gi(i, {
						get id() {
							return F(l).id;
						},
						get person() {
							return F(S)[F(l).id];
						},
						get canEdit() {
							return F(e);
						},
						get viewer() {
							return F(m).viewer;
						},
						get people() {
							return F(S);
						},
						get reviewTypes() {
							return F(m).review_types;
						},
						get retypeTypes() {
							return F(m).retype_types;
						},
						get connect() {
							return _[F(l).id];
						},
						get now() {
							return F(g);
						}
					});
				}
				R(e, n);
			},
			$$slots: { default: !0 }
		});
	};
	a(re, (e) => {
		F(d) && F(m) ? e(ae) : F(A) && e(I, 1);
	}), Fa(X(re, 2), {}), Z(() => M.inert = F(A)), R(e, j), Y();
}
// src/main.js
var Ya = (e) => ce(Ja, { target: e }), Xa = () => new Promise((e) => {
	let t = new URL(
		/* @vite-ignore */
		"panel.css",
		import.meta.url
	);
	t.search = new URL(import.meta.url).search;
	let n = Object.assign(document.createElement("link"), {
		rel: "stylesheet",
		href: t.href
	});
	n.onload = n.onerror = e, document.head.append(n);
});
customElements.define("fitbridge-panel", class extends HTMLElement {
	#e = !1;
	set hass(e) {
		pt(e);
		let t = e.themes?.darkMode ?? matchMedia("(prefers-color-scheme: dark)").matches;
		document.documentElement.dataset.theme = t ? "dark" : "light", !this.#e && (this.#e = !0, this.style.display = "block", this.style.height = "100%", Xa().then(() => {
			let e = this.appendChild(document.createElement("div"));
			e.id = "app", Ya(e);
		}));
	}
});
