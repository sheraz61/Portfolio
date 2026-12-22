---
title: "Why Retrying a Failed Request Can Make Everything Worse"
date: "2026-09-27"
description: "Exploring retry storms and metastable failure states: why intuitive client-side retries amplify backend saturation, and why simple backoff with jitter is not always enough."
tags: ["Distributed Systems","Resilience","Metastable Failure","Performance"]
sections: ["ddia","system-design"]
ddiaChapter: 2
cover: "/images/blog/why-retrying-a-failed-request-can-make-everything-worse/fig-01.png"
---

You refresh the page. Nothing. You refresh again. Still nothing. So you refresh a third time, a little annoyed now, because the site was fine an hour ago.

The part almost nobody realizes in that moment is this. Your third refresh isn’t just you checking if the site is back. It’s a brand new request landing on a server that was already struggling to keep up. Multiply that by every other frustrated person doing the exact same thing at the exact same time, and the refreshing itself becomes part of the reason the site stays down.

That single idea is the thread running through everything in this article. Response time, throughput, why systems slow down the way they do, and why the most natural human reaction to a slow website, trying again, can be the thing that keeps it broken.

![](/images/blog/why-retrying-a-failed-request-can-make-everything-worse/fig-01.png)

## Two Numbers That Describe Performance

When people say a system is **fast** or **slow**, they’re usually talking about one of two very different things, and mixing them up is where a lot of confusion starts.

**Response time** is how long one person waits for one answer. You tap a button, response time is the seconds between that tap and something showing up on your screen. It’s measured in time, seconds or milliseconds, and it’s the number the actual human staring at their phone cares about.

**Throughput** is how much total work the system is getting done, across everyone, at once. Not how long your request took, but how many requests the whole system can process every second. It’s measured in somethings per second, posts per second, orders per second, requests per second.

Think about a social network where people post updates and follow each other. Posts per second and timeline writes per second are throughput numbers, they describe the whole system’s workload. Time to load your own home feed and time until your post shows up for a follower are response time numbers, they describe what one person experiences. Same system, two completely different questions.

## Why Things Get Slower Right Before They Break

Something isn’t obvious until you actually see it happen. In most systems, response time doesn’t rise gently as more people use it. It stays basically flat for a long stretch, and then, right as the system gets close to its real limit, it shoots up sharply.

Think about a single cashier at a store. While there’s spare capacity, the line stays short no matter how many people walk in, because the cashier finishes with one customer before the next one even feels like they waited. But once customers start arriving at close to the same rate the cashier can actually check people out, that spare capacity disappears, and even a small, ordinary burst, three people walking in together instead of one, creates a line that’s suddenly much longer than you’d expect. Every new person isn’t just waiting for their own turn anymore. They’re waiting behind everyone who arrived before them too.

That pileup effect is called **queueing**, and it’s exactly what happens inside a server. When a request shows up and the CPU is already busy handling an earlier one, the new request waits its turn. As the system gets closer to using all its capacity, that wait time grows out of proportion to how busy the system looks on the surface.

The book draws that exact relationship out as a curve. Flat and low for a long stretch, then a sharp, almost vertical climb right as throughput closes in on what the hardware can actually handle.

![Figure 2–3 from Designing Data-Intensive Applications, by Kleppmann & Riccomini](/images/blog/why-retrying-a-failed-request-can-make-everything-worse/fig-02.png)
*Figure 2–3 from Designing Data-Intensive Applications, by Kleppmann & Riccomini*

## When a Slow System Refuses to Get Better

The refresh story from the start comes back in right about now, because this is exactly the mechanism behind it.

If a system is sitting close to that overload point, with a long queue of requests waiting to be handled, response times can stretch out so much that clients simply give up waiting and resend their request. That resend adds even more traffic to a system that was already struggling, which pushes response times up even further, which causes even more people to give up and resend. This spiral has a name, a **retry storm**.

The genuinely unsettling part is what happens after the original spike passes. You’d expect a system to bounce back once real demand drops. Sometimes it doesn’t. It can stay stuck in this overloaded state indefinitely, doing plenty of work but accomplishing very little of it, until someone manually restarts it. This stuck state is called a metastable failure, and researchers who went looking for real examples of it found something worth taking seriously. Digging through public post-incident reports from companies like AWS, Google Cloud, and Microsoft Azure, they documented 21 clear cases across 11 different organizations. When they looked at what kept each of those systems stuck, the single most common cause, showing up in more than half of the 21 cases, was retry traffic. Four of those cases happened at AWS alone.

There’s a real, meaningful difference worth keeping straight here. A retry storm is the flood of extra traffic caused by clients retrying failed requests. A metastable failure is the broader, stuck state that outlives whatever triggered it in the first place, retries are one common way a system ends up there, but not the only way.

The book that got me into all this names a handful of tools engineers reach for to stop this spiral before it starts, backoff, circuit breakers, token buckets, load shedding, and backpressure. That’s five distinct ideas, so rather than rush through all of them, this piece sticks to the first one, backoff, and the trick that makes it actually work, jitter. Circuit breakers and token buckets get their own piece next, and load shedding and backpressure the one after that.

## A Retry Storm, Shown With Real Numbers

Before getting into the fix, it’s worth seeing exactly how bad this problem gets, with actual numbers instead of just a description.

There’s a well known simulation built around something called **optimistic concurrency control (OCC)**, a common way multiple clients safely update the same piece of data without stepping on each other’s writes. Picture a pile of clients all racing to update the same database row at once. Only one client can win each round, so the total time for everyone to eventually succeed grows in a straightforward way as more clients pile in. That part isn’t surprising.

What is surprising is the total amount of work the system ends up doing. It doesn’t grow at that same steady rate. With N clients contending for that one row, the total work grows with N squared. Double the number of competing clients, and the system isn’t doing twice the work anymore. It’s doing roughly four times the work. That’s the actual shape of a retry storm in miniature, a small increase in contention turning into a much larger spike in load, because every failed attempt just becomes another attempt competing with all the others.

## Backoff: Wait a Bit Longer Each Time You Fail

The first real fix for this is backoff. Instead of retrying the instant a request fails, you wait, and you wait a bit longer after each failed attempt, up to some maximum cap.

```text
sleep = min(cap, base * 2 ** attempt)
```

It’s worth being precise about what this actually buys you, because it’s easy to overstate. Backoff doesn’t guarantee the server has magically freed up whatever resource your request needs. What it does is slow down how fast a struggling system keeps getting handed new work by you specifically, instead of you piling on immediately and making things worse.

Backoff genuinely helps, but it doesn’t fully solve the problem by itself, and the reason is worth sitting with. If every client that fails at the same moment backs off by roughly the same amount, they all come back and retry at roughly the same moment too. You’ve delayed the exact same pile-up. You haven’t actually spread it out.

## Jitter: Randomness on Purpose

The fix for that is jitter, and it sounds backwards the first time you hear it. You improve a system’s behavior by adding randomness to it on purpose.

The simplest version, full jitter, waits a random amount somewhere between zero and the backoff time, instead of always waiting the full amount.

```text
sleep = random_between(0, min(cap, base * 2 ** attempt))
```

Picture staggering lunch breaks across an office instead of sending everyone to the elevator at exactly noon. Send everyone at once, the elevator jams. Let people trickle out over a twenty minute window instead, and almost nobody waits long at all. Same number of people, same total demand, completely different experience, purely because the timing got spread out.

Running that same contention simulation with 100 clients competing for one row, adding **full jitter** cut the total number of retry calls needed by more than half compared to plain backoff with no randomness, and meaningfully improved how long it took everyone to finish. Same clients, same failure, same backoff formula. The only change was randomizing the wait.

Full jitter isn’t the only version. **Equal jitter** always keeps half the backoff time fixed and only randomizes the other half, so you never get an unusually short sleep.

```text
temp = min(cap, base * 2 ** attempt)
sleep = temp / 2 + random_between(0, temp / 2)
```

The idea is to always keep some of the slowdown from the backoff itself. In practice, it ends up doing slightly more total work than full jitter and takes noticeably longer to finish, which makes it the weakest of the three approaches in most comparisons.

**Decorrelated jitter** is the third option. Instead of basing the maximum wait purely on the attempt number, it grows the maximum wait based on the client’s own previous wait.

```text
sleep = min(cap, random_between(base, previous_sleep * 3))
```

Here previous\_sleep means whatever this same client waited last time, not the number being calculated right now. The honest comparison between this and full jitter is that full jitter tends to use less total work, while decorrelated jitter can sometimes finish faster. Neither one is a clear universal winner over the other. Equal jitter, though, is a clear step behind both.

## Why Backoff Doesn’t Always Help

This is the part that reframed the whole topic for me. Backoff only works in some situations, and figuring out which situation you’re actually in matters more than knowing the formula.

A short spike of overload, a flash sale, a brief network hiccup, a burst of scheduled jobs all firing at once, genuinely benefits from backoff. It spreads the burst out and buys the system room to recover.

A long spike is where it gets interesting, because there are two very different situations hiding under that one label. Picture a website with two million people visiting once a day, each one completely independent of the others. If some of them hit an error and back off, that does nothing to reduce the total flow of new visitors showing up, because every new visitor is a fresh first attempt with no idea anyone else backed off. Backoff can only slow down repeat attempts. It has no power over brand new ones arriving at their own pace regardless.

Now picture something different, a handful of worker processes polling a queue for jobs, one after another. Backoff works beautifully here, because each worker’s next request genuinely waits behind its own backoff timer. Slowing down retries here actually slows down the total rate of requests, because there’s no separate wave of new arrivals showing up no matter what.

The distinction underneath both examples comes down to **first tries versus second tries**. A first try is the first time a client attempts something. A second try is a retry of a failed first try. Backoff only ever acts on second tries, since a client only learns something went wrong after its first attempt already happened. If a system is overloaded by too many first tries, and the number of clients producing them is effectively unlimited, backoff on retries can’t touch that population, because those requests were never retries to begin with.

If the system has a normal, healthy rate of first tries but a flood of second tries pushing it into overload, backoff helps, but only if the client population is small and serial enough that slowing today’s retries also delays tomorrow’s first tries. For long running overload with a large or unbounded number of clients, waiting longer isn’t the fix. Reducing the total amount of retry traffic is, and that’s a job for something more deliberate than a sleep timer.

That’s exactly the boundary this piece stops at on purpose. Backoff and jitter control the timing of retries. They don’t decide how much retry traffic the system should tolerate in the first place, and that decision is where token buckets and circuit breakers come in, which is where this series picks up next.

If you’ve ever watched a retry storm take down a system that would have recovered fine on its own, I’d like to hear what that looked like.
