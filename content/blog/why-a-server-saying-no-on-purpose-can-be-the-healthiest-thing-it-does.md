---
title: "Why a Server Saying No on Purpose Can Be the Healthiest Thing It Does"
date: "2026-10-04"
description: "Why intentional rejection protects overall system viability: understanding backpressure, rate-limiting, and load shedding to avoid catastrophic crashes when incoming traffic peaks."
tags: ["System Design","Backpressure","Load Shedding","Architecture"]
sections: ["ddia","system-design"]
ddiaChapter: 2
cover: "/images/blog/why-a-server-saying-no-on-purpose-can-be-the-healthiest-thing-it-does/fig-01.png"
---

A packed restaurant on a Friday night has two options when the kitchen is full. Keep seating every walk-in and let every table’s food come out slow and cold. Or stop seating new walk-ins for twenty minutes and keep the tables already sat happy. The second option feels rude. It’s also the one that keeps the restaurant’s reputation intact.

Parts one and two of this series were about the client’s side of overload, when to retry, how long to wait, and when a circuit breaker or a retry budget should step in and say stop. This part flips the view around. The server isn’t a passive victim in all this. It has its own tools, and the best one looks a lot like that restaurant turning people away on purpose.

![](/images/blog/why-a-server-saying-no-on-purpose-can-be-the-healthiest-thing-it-does/fig-01.png)

## Why Servers Slow Down Before They Ever Say No

Before getting into the fix, it helps to see what overload actually looks like from inside a server, because it isn’t a clean, sudden wall.

Run a load test on almost any service and the same pattern shows up. Latency at low utilization is noticeably lower than latency at high utilization, even before anything looks broken. Under heavy load, a handful of ordinary mechanics start working against you. Threads compete for a shot at the CPU. The operating system spends more time switching between them. Garbage collection runs longer and more often. Reads and writes queue up waiting on disks and network cards that are just as busy as everything else. None of these is a failure by itself. All of them get worse together, and eventually the system crosses a point where performance doesn’t just degrade, it degrades faster the more loaded it gets.

## The Ceiling Nobody Can Engineer Around

An older idea called **Amdahl’s law** explains part of why throwing more machines at a problem doesn’t always help the way you’d hope. Some part of almost every real system has to happen one thing at a time, a shared lock, a single database connection pool, one piece of state that can’t be split up, and that serial part puts a hard ceiling on how much all the extra parallel capacity can actually buy you. Picture a kitchen with ten chefs cooking in parallel but a single register ringing people up. Adding an eleventh chef doesn’t get food out the door any faster, because everything is still funneling through that one register in the end.

A newer idea called the **universal scalability law** takes that same intuition further. It doesn’t just account for the one register everyone has to funnel through. It also accounts for the cost of the chefs coordinating with each other, checking in, handing off, staying in sync as more of them get added to the kitchen. That coordination cost doesn’t just flatten out throughput the way Amdahl’s law predicts. Past a certain point, it can make throughput actively get worse as you add more workers, because the extra people spend more of their time coordinating than cooking.

The detail that matters most for what comes next is this. Throughput has a real ceiling, a system genuinely cannot process more than its resources allow. Latency doesn’t work that way. Without something explicitly built to stop it, a system can keep admitting new work well past the point where doing so is actually useful, getting slower and slower on each request instead of refusing the ones it can’t serve well. Nothing about a plain, unprotected system naturally knows when to say no. That’s exactly why load shedding has to be designed on purpose, not assumed.

## Load Shedding: Saying No on Purpose

Load shedding is the restaurant host, implemented in software. When a server detects it’s approaching a real resource limit, through signals like queue depth, how many requests are being handled concurrently, CPU saturation, or latency creeping upward, it starts actively rejecting some incoming requests instead of trying to serve every single one slowly. The goal isn’t fewer customers out of stubbornness. It’s keeping the requests the server does accept fast enough to actually be useful, instead of technically accepted but too slow to matter.

Getting this right in practice turns out to be a genuinely hard engineering problem, not just a policy decision. AWS’s own engineering team wrote about this challenge honestly in a piece on using load shedding to avoid overload. They wanted to find the ideal value for maximum connections to allow on a load balancer, and the value that worked never stayed right for long. Set it too low, and the load balancer cuts off traffic the service could have easily handled, wasting capacity that was sitting right there. Set it too high, and servers slow down and become unresponsive under the extra load. Even a value that’s correct today stops being correct once the workload shifts or a downstream dependency’s performance changes, and then you’re back to outages or wasted capacity until someone notices and adjusts it again.

The first line of defense against overload isn’t load shedding at all. It’s proactively scaling the system before it ever gets close to its limit, adding capacity ahead of demand instead of reacting after the fact. Load shedding is what catches the cases that scaling didn’t catch in time, the sudden spike, the dependency that slowed down without warning, the moment where there simply isn’t time to spin up more capacity before the damage is done.

## Throughput and Goodput Are Not the Same Thing

This next distinction changes how you should read the phrase “the server is up,” and it actually takes three separate ideas to get it right, not two.

**Request rate** is how much work is arriving at the server every second, the raw flood of incoming calls, whether or not the server can keep up with any of it. **Throughput** is how much of that work the system actually finishes processing per second. **Goodput** goes one step further than both. It’s how much of that completed work turns into something genuinely useful for whoever asked for it, successful, correct, and delivered while the answer still matters to the client waiting on it.

A server can show solid throughput and almost no goodput at the same time. Picture a call center that answers every single incoming call, technically processing all of them, but puts each caller on hold for forty minutes first. Almost everyone hangs up before a human ever picks up. The phones were busy and working the entire time. Almost none of that effort actually helped anyone. That’s exactly what an overloaded server can look like once its response times blow past what clients are willing to wait for. If the work being counted as throughput takes longer than the client was ever going to wait, a lot of it ends up thrown away or simply useless by the time it’s done, and throughput alone will never show you that. Only goodput will.

## Timeout: The Client’s Patience Limit

One number quietly decides where the line between slow and failed actually sits, the timeout, how long a client is willing to wait before giving up on an answer entirely.

The moment the client’s patience runs out, the request becomes a failure from the client’s point of view, even if the server is still working on it, or even if the server eventually finishes it successfully. The client has no way to know that. All it knows is that it stopped waiting. Picking that timeout number is harder than it looks. Too short, and you fail requests that would have worked fine with a little more patience. Too long, and clients sit around wasting time and resources on something that was doomed anyway. It’s the exact tension of being on hold with support, hang up too early and you miss getting helped, stay on the line forever and you’ve burned your whole afternoon on a call that was never going anywhere.

## Why Overload Feeds Itself

Put queueing, timeouts, and retries together and the real danger of overload shows up, it isn’t a flat problem, it’s a feedback loop.

When a client times out, two bad things happen at once. The client gets an error, which is annoying on its own. The server, meanwhile, may well keep spending resources finishing that same request, since it has no idea the client already gave up. Whatever it produces might still get cached, saved, or committed somewhere. It just won’t do the original caller any good, since that caller isn’t listening anymore, and in an already overloaded system, work that stops providing value to anyone is work the system could have spent on something else. Worse, the client usually retries, adding fresh load right back onto a server that was already struggling. Picture a chain of services, a client calling one service, which calls another, which calls a third. If multiple layers in that chain independently retry on failure, one overloaded service at the bottom can set off a cascade of retries multiplying upward through every layer above it. A single slow dependency can end up amplified into an outage across an entire chain of services that were each individually fine on their own.

## Backpressure: Telling the Producer to Slow Down Directly

Load shedding and backpressure solve this from two different angles, not one angle with extra manners. Load shedding reduces work by rejecting some requests outright, after they’ve already arrived. Backpressure works further upstream. It’s the server telling whoever is sending it work to slow down the rate they’re sending it at in the first place, rather than waiting for the flood to arrive and sorting it out at the door.

The two aren’t competing with each other. They usually work together. A consumer that’s getting saturated can signal upstream to slow down, while still shedding whatever work shows up anyway that it genuinely can’t handle safely. One manages the rate coming in. The other manages what happens to the excess that gets through regardless.

## How the Whole Three Part Story Fits Together

Zoom out and the last three pieces trace one continuous argument about overload. Part one showed that clients control when they retry, through backoff and jitter, but that timing alone can’t fix an unbounded flood of brand new first-time traffic. Part two showed that circuit breakers and retry budgets try to control how much retry traffic gets generated in the first place, and that both tools get noisy and unreliable once there are enough small, independent clients involved. This part showed that the server was never a helpless bystander in any of this. It can shed load on purpose, push back on producers directly, and measure its own health by goodput instead of a throughput number that quietly lies to you.

None of these tools is the whole answer by itself. Backoff helps with short spikes and does nothing for an endless stream of new, independent clients. Circuit breakers save you from cascading failure but can treat a partial failure as a total one if they’re scoped too broadly. Load shedding protects the requests a server does accept, but only if someone bothered to build it before the next overload shows up uninvited. The real skill was never memorizing what each mechanism does. It’s recognizing which kind of overload you’re actually looking at, and knowing which side of the client-server relationship actually has the power to fix it.

That’s the end of day four. If you’ve built a system that had to learn how to say no on purpose, I’d like to hear how you decided where to draw that line.

---

**Sources**

AWS Builder Center, [Using load shedding to avoid overload](https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload)

Matthew Sackman, [Pushing Back](https://wellquite.org/posts/lshift/pushing_back/)
