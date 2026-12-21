---
title: "Renders, Memoization, and Refs: Everything I Learned Prepping for React Interviews"
date: "2026-07-19"
description: "Comprehensive deep dive into React reconciliation, render passes, useMemo, useCallback trade-offs, and mutable ref values under the hood."
tags: ["React","Performance","Interviews"]
sections: ["frontend"]
cover: "/images/blog/renders-memoization-and-refs-everything-i-learned-prepping-for-react-interviews/fig-01.png"
---

I’m writing this while prepping for my own interviews. Not as an expert lecturing you, just a fellow developer organizing what finally made sense to me. If you’re prepping too, I hope this saves you the week it took me to connect these dots.

Let’s start from the very beginning.

![](/images/blog/renders-memoization-and-refs-everything-i-learned-prepping-for-react-interviews/fig-01.png)

### What Actually Is a “Render” in React?

Here’s the thing nobody tells you clearly when you start: **a render is not “React updates the screen.”** A render is just React calling your component function and asking, *“if state/props are like this, what should the UI look like?”*

That’s it. Rendering is React doing math on paper. It hasn’t touched the actual screen yet.

Think of it like a chef writing down a recipe on a piece of paper before cooking anything. Writing the recipe (render) is not the same as actually plating the food and putting it on the table (commit). React always does these as two separate steps.

### The Two Phases, In Order

**1\. Render Phase** React calls your component function. It gets back a description of the UI plain JavaScript objects describing “I want a div here, a button there.” This is pure calculation. Nothing on the actual DOM changes yet. React builds this into something internally called a **Fiber tree** basically a to-do list of every component and what it should look like.

**2\. Reconciliation** React then compares the new Fiber tree with the previous one. It asks: *“What’s actually different from last time?”* This comparison process is called **reconciliation** it’s how React figures out the minimum set of changes needed, instead of rebuilding the whole page from scratch.

**3\. Commit Phase** Only now does React touch the real DOM. It applies just the differences it found updating a text node here, adding an attribute there. This is the only phase where the browser actually repaints anything.

**Double Buffering**: React actually keeps two versions of this Fiber tree at once. One is called current, which represents what’s currently on screen, and the other is called workInProgress, which is the new version being built. Once the work is done, React just swaps which one is “current.” People sometimes compare this to double buffering in graphics rendering, where you draw the next frame in the background before swapping it in, so the user never sees a half finished frame.

### What Triggers a Render?

Three things, and only three things:

-   State changes (`setState`, `useState` updater)
-   Parent re-renders (a child re-renders whenever its parent does by default, regardless of whether its own props changed)
-   Context value changes (anyone consuming that context re-renders)

That middle point is the one that surprises people. **A child doesn’t need its own props to change to re-render its parent re-rendering is enough.** This single fact is the reason `React.memo`, `useMemo`, and `useCallback` exist at all. Hold onto that thought we're about to build on it.

### Why Memoization Matters So Much

Here’s the uncomfortable truth: **React re-renders are cheap individually, but expensive in bulk.** One component recalculating its JSX is nothing. A thousand components recalculating because one checkbox changed that’s when your app starts feeling laggy.

Memoization is simply this idea: **“If nothing that affects the output has changed, don’t redo the work reuse the answer from last time.”**

It’s the difference between a student who re-solves 2+2 every single time it appears in a worksheet, versus one who just writes “4” because they remember. Both get the right answer. One wastes time getting there.

But here’s the part that trips people up in interviews: **memoization itself isn’t free.** React has to store the old value, compare it to the new one, and decide whether to reuse it. If the calculation you’re “saving” is cheaper than the comparison itself, you’ve made things slower, not faster. This is why senior engineers don’t memoize everything — they memoize *deliberately*.

## React.memo The Gateway

`React.memo` is the bouncer at the club door. It looks at a component's incoming props and asks: *"Are these actually different from last time?"* If not, it turns the re-render away at the door the component doesn't run again, and the DOM doesn't get touched.

```javascript
const UserCard = React.memo(function UserCard({ name, age }) {
  console.log('Rendering UserCard');
  return <div>{name} - {age}</div>;
});
```

Without `React.memo`, `UserCard` re-renders every time its parent renders even if `name` and `age` are exactly the same. With it, React does a shallow comparison of props first, and skips the render if nothing changed.

**The catch:** the comparison is shallow. If you pass an object or a function as a prop, React compares it by *reference*, not by contents. A brand-new object `{}` is never equal to yesterday's `{}`, even if they look identical. This is exactly why `useMemo` and `useCallback` exist to make sure the *reference* stays stable across renders, so `React.memo` actually has something to say "yes, this is the same" to.

## useCallback — Keeping Function References Stable

Every time a component renders, any function defined inside it is a **brand new function** in memory even if the code inside is word-for-word identical to last time.

```javascript
function Parent() {
  const handleClick = () => console.log('clicked'); // new function every render
  return <Child onClick={handleClick} />;
}
```

If `Child` is wrapped in `React.memo`, it doesn't matter it still re-renders every time, because `onClick` looks "new" on every pass, even though logically it's the same function.

`useCallback` fixes this by returning the *same* function reference across renders, as long as its dependencies haven't changed:

```javascript
const handleClick = useCallback(() => {
  console.log('clicked');
}, []); // same reference every render
```

**Important interview point:** `useCallback` only matters when it's paired with something that actually checks reference equality like `React.memo`, or a dependency array in another hook. Slapping it on a function passed to a plain `<button onClick={...}>` does nothing useful, because a native DOM button never compares old vs. new function references.

## useMemo — Keeping Computed Values Stable

Same idea as `useCallback`, but for *values* instead of *functions*.

```javascript
const filteredUsers = useMemo(() => {
  return users.filter(u => u.active); // only recompute if `users` changes
}, [users]);
```

Without `useMemo`, this filter runs on every single render, even if `users` hasn't changed at all. With it, React caches the result and only recalculates when a dependency in the array actually changes.

**When it’s worth it:** expensive computations — filtering/sorting large lists, heavy math, transforming big datasets. **When it’s not:** anything trivial. `const total = price * qty` doesn't need `useMemo`. You'd be paying more for the memoization machinery than you'd ever save.

## useEffect — Talking to the Outside World

`useEffect` is for anything that isn't "calculate and display." Fetching data, subscribing to a WebSocket, setting a timer, manually touching the DOM, syncing with `localStorage` these are all *side effects*, things that reach outside of React's pure render-and-display cycle.

```javascript
useEffect(() => {
  const timer = setInterval(() => console.log('tick'), 1000);
  return () => clearInterval(timer); // cleanup — runs before the next effect, or on unmount
}, []);
```

**The rule that saves you from 90% of bugs:** if a value is used inside the effect, it belongs in the dependency array. Skipping this creates a **stale closure** your effect keeps using an old, outdated value from a previous render, because the function “closed over” that old variable and was never told to update.

`useEffect` runs **after** the browser has painted the screen. That's important and it's exactly why we need to talk about its sibling next.

## useEffect vs. useLayoutEffect — Timing Is Everything

This is where render-phase knowledge actually pays off. Remember: render phase happens, then commit phase paints the DOM. The question is *when* does your side-effect code run, relative to that paint?

-   `**useEffect**` runs **after** the browser paints. The user sees the UI first, then your effect runs. This is why it's async and non-blocking it doesn't hold up what the user sees.
-   `**useLayoutEffect**` runs **synchronously, right after DOM mutations, but before the browser paints anything.** It blocks the paint until it's done.

**Why would you ever want to block the paint?** Measuring the DOM. Say you need to measure an element’s height and then adjust a position based on that measurement a tooltip that needs to flip when it’s near the screen edge. If you did that in `useEffect`, the user would briefly see the tooltip in the *wrong* position for a split second, then see it "jump" to the correct spot. `useLayoutEffect` prevents that flicker by doing the measurement-and-adjustment before anything is shown.

**The rule:** default to `useEffect`. Only reach for `useLayoutEffect` when you have a visible flicker caused by measuring or adjusting the DOM before paint.

## The SSR Gotcha

Here’s the part that catches people in real interviews: `**useLayoutEffect**` **doesn't work the same way on the server.** Server-side rendering has no DOM, no browser, no paint so there's nothing to run "before paint." React will throw a warning along the lines of:

> useLayoutEffect does nothing on the server…

If your component runs during SSR (Next.js, Remix, etc.) and you use `useLayoutEffect`, you'll get this warning, and the effect simply won't run until hydration on the client. The common fix is to conditionally use `useEffect` on the server and `useLayoutEffect` on the client, or just default back to `useEffect` unless you truly need the pre-paint timing.

## useRef — The Component’s Sticky Note That Doesn’t Trigger Renders

`useRef` gives you a box that holds a value across renders but changing it **never causes a re-render.** This is the key difference from `useState`.

```javascript
const countRef = useRef(0);

function handleClick() {
  countRef.current += 1;
  console.log(countRef.current); // updates instantly, but no re-render happens
}
```

**Internally**, a ref is just a plain JavaScript object: `{ current: value }`. React creates this object once, on the first render, and hands you back the *exact same object* on every subsequent render. That's the whole trick — it's mutable, and React never touches or watches it for changes.

Compare that to `useState`: every `setState` call tells React "hey, something changed, please re-render and recalculate the UI." A ref never does that. It's just quiet, persistent storage that survives between renders without asking React to do anything.

## A Practical Example — Combining useRef with useEffect

```javascript
function Timer() {
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => console.log('tick'), 1000);
    return () => clearInterval(intervalRef.current); // cleanup uses the same ref
  }, []);

  return <p>Check your console.</p>;
}
```

Here, the ref stores the interval ID so the cleanup function can find and clear it later. If we’d used `useState` for this, updating it would trigger a pointless re-render every time we saved the interval ID — the UI doesn't depend on that ID at all, so there's no reason to re-render because of it.

**The general rule:** if a value needs to persist across renders but the UI should *not* re-render when it changes, it belongs in a ref, not state.

## Quick Recap (Sticky Note Version)

-   **Render** = React calculating what the UI *should* look like. **Commit** = React actually updating the DOM.
-   **Memoization** = don’t redo work if nothing relevant changed — but it has its own cost, so use it deliberately.
-   **React.memo** = skips re-rendering a component if props are shallowly equal.
-   **useCallback** = keeps a function’s reference stable (matters only with `React.memo` or dependency arrays).
-   **useMemo** = keeps a computed value stable (worth it only for genuinely expensive work).
-   **useEffect** = for the outside world, runs after paint.
-   **useLayoutEffect** = for DOM measurements, runs before paint, doesn’t work during SSR.
-   **useRef** = persistent value across renders that never triggers a re-render.

## Interview Follow-Up Questions, Answered

### 1\. Can you implement `useCallback` using only `useMemo`? Show the code.

Yes `useCallback` is really just `useMemo` that returns a function instead of a value:

```javascript
function useCallback(fn, deps) {
  return useMemo(() => fn, deps);
}
```

`useMemo(fn, deps)` normally *runs* `fn` and memoizes its return value. But if the function you pass to `useMemo` simply returns another function without calling it, you get back a memoized *reference* to that function — which is exactly what `useCallback` does. They share the same underlying caching mechanism; `useCallback` is just a convenience wrapper.

## 2\. How does the React Compiler eliminate the need for manual memoization? What analysis does it perform?

The React Compiler is a **build-time tool** (a Babel/SWC plugin) that reads your component’s source code before it ever runs in the browser. It doesn’t do anything at runtime all the thinking happens during your build step.

It performs **static analysis** in a few stages:

-   **Dependency graph construction** it maps out every prop, state value, and derived variable in your component, and tracks which ones depend on which.
-   **Reactivity classification** each value gets labeled as *static* (never changes, like a constant), *reactive* (comes directly from props/state), or *derived* (computed from reactive values).
-   **Cache insertion** based on that graph, it automatically inserts the equivalent of `useMemo`/`useCallback`/`React.memo` at the exact points where a value's dependencies haven't changed, without you writing any of it by hand.

The key assumption it relies on is that your code follows the **Rules of React** — pure render functions, no mutating props directly, etc. If you break those rules, the compiler quietly skips optimizing that component rather than risk incorrect behavior.

### 3\. You have a component that renders 60 times per second (an animation). Should you use `useMemo` for computed values inside it? Why or why not?

Generally, **no** and this is a great “gotcha” interview question because the intuitive answer (“more renders = more need for memoization”) is backwards here.

At 60 renders per second, your dependencies are *changing on almost every single render* that’s the entire point of an animation. `useMemo` only pays off when dependencies stay the *same* across renders, letting you skip recomputation. If the values are constantly changing anyway, `useMemo` will recompute every single time regardless, and you're now paying for the comparison overhead **and** the recomputation strictly worse than just doing the computation directly.

For animations, the better tools are usually `requestAnimationFrame`, keeping the animated value out of React state entirely (mutating a ref or a direct style property), or using a library built for this (Framer Motion, React Spring) that bypasses the normal render cycle for high-frequency updates.

## 4\. Why would you store a WebSocket connection in a ref instead of state? What would go wrong if you used state?

A WebSocket connection object doesn’t belong in the UI — it’s not something you display, it’s a live, mutable connection your code needs to talk to over time (send messages, close it, reconnect it). That’s a textbook case for `useRef`.

If you stored it in state instead:

-   Every time you “updated” the connection (even just to store the same object again), you’d trigger a re-render even though nothing about the UI actually needs to change.
-   Because state updates are asynchronous and tied to the render cycle, you risk acting on a **stale** version of the connection inside closures (like an event handler that captured an old socket reference before a reconnect happened).
-   You could accidentally trigger reconnect logic in a `useEffect` dependency array, because the "same" socket object might get a new reference on each render if you're not careful causing infinite reconnect loops.

A ref avoids all of this: it’s a stable box that holds the live connection, mutates in place, and never causes an unnecessary render.

## 5\. Can you explain the callback ref pattern? When is it better than `useRef`?

A **callback ref** is when you pass a *function* to the `ref` attribute instead of a ref object:

```javascript
<div ref={(node) => {
  if (node) {
    console.log('Mounted:', node);
  } else {
    console.log('Unmounted');
  }
}} />
```

React calls this function with the DOM node when it mounts, and calls it again with `null` when it unmounts. Unlike `useRef`, which just silently stores the value, a callback ref gives you a **hook into the exact moment of attachment and detachment.**

**When it’s better than** `**useRef**`**:** whenever you need to *react* to the ref being set or removed for example, measuring an element's size the instant it mounts, setting up a third-party library (like a map or chart) that needs a DOM node immediately on attach, or managing a dynamic list of refs (like an array of items) where a plain `useRef` object doesn't naturally scale. `useRef` just gives you a box to check later; a callback ref gives you an event.

## 6\. In React 19, refs work as regular props (no `forwardRef`). How does this simplify component APIs?

Before React 19, `ref` was treated as a special, reserved prop. Function components couldn't just receive it like any other prop you had to wrap the component in `forwardRef(...)`, which took `(props, ref)` as two separate arguments instead of one clean props object. This meant:

-   Two different mental models for “regular props” versus “the ref prop.”
-   Extra boilerplate and TypeScript generics gymnastics for typing `forwardRef` components correctly.
-   Confusing errors like *“Function components cannot be given refs”* for newcomers who didn’t know about `forwardRef` yet.

In React 19, `ref` is just... a prop. You destructure it exactly like any other:

```javascript
function MyInput({ ref, ...props }) {
  return <input ref={ref} {...props} />;
}
```

No wrapper function, no special two-argument signature, no separate typing pattern. This matters for interviews because it signals a broader shift in React’s philosophy: reducing the number of “special cases” a developer needs to memorize, and making the props object the single, consistent source of truth for everything a component receives refs included.

---

If you’re prepping alongside me, I’d love to know: which one of these actually clicked for the first time reading this render phases, `useLayoutEffect` timing, or the callback ref pattern? Drop it in the comments, let's compare notes.
