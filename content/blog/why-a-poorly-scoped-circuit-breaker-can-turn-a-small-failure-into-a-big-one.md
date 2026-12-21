---
title: "Why a Poorly Scoped Circuit Breaker Can Turn a Small Failure Into a Big One"
date: "2026-09-29"
description: "The anatomy of blast radiuses: how over-eager or broadly scoped circuit breakers turn localized component errors into widespread system outages, and how to scope fault boundaries properly."
tags: ["Reliability","Circuit Breakers","Distributed Systems","Architecture"]
sections: ["ddia","system-design"]
ddiaChapter: 2
cover: "/images/blog/why-a-poorly-scoped-circuit-breaker-can-turn-a-small-failure-into-a-big-one/fig-01.png"
---

One toaster shorts out in your kitchen. One overloaded circuit trips, and suddenly everything connected to that circuit stops working. Your fridge, your router, whatever else shares that line. Every one of those devices was working perfectly fine a second ago.

Software engineers borrowed this exact idea and put it inside their systems. It turns out the borrowed version has a similar weakness. Under the right conditions, a circuit breaker that watches too broad a piece of the system can take a small, local failure and make it look like a much bigger one.

In part one of this series, the focus was on timing. Backoff and jitter decide when a client retries. They don’t decide whether retrying is a good idea at all, or how much retry traffic a system should put up with. This piece is about the tools built for that job, circuit breakers and token buckets. Both are useful. Neither one is clean.

![](/images/blog/why-a-poorly-scoped-circuit-breaker-can-turn-a-small-failure-into-a-big-one/fig-01.png)

## What a Circuit Breaker Does in Software

A software circuit breaker sits in front of a call that might fail. It watches how many of those calls have failed recently. Once the failures cross a threshold, the breaker trips. From that point on, every call returns an error immediately, without even attempting the real operation.

Think about a shopping site. The product page calls a separate service to show recommendations. If the recommendation service starts hanging, every visitor’s page load ends up waiting on it. With a few hundred visitors, that means a few hundred threads all stuck waiting on something that is not going to answer. Those threads are also needed for everything else the site does, so the whole site slows down because of one broken side feature.

This is the real danger with remote calls. A call to another machine can fail outright, or it can hang without any answer until some time limit runs out. When many callers all depend on one unresponsive service, they run out of critical resources, and the failure spreads across systems that were healthy a minute earlier. Engineers call this a cascading failure.

A circuit breaker cuts that chain. After a few failures, it stops sending calls to the broken service. The callers get an instant error and move on, instead of piling up in a waiting line.

There are two clear benefits here.

The first is failing early. If a call is going to fail anyway, there is no point spending time and resources on it. Return the error now and save the work.

The second is graceful degradation. Once the breaker trips, the shopping site can simply hide the recommendations section and show the rest of the page normally. The customer still buys the product. They just don’t see the extra suggestions.

Both benefits are real, and both make sense. The trouble starts when the system behind the breaker is not one simple service.

## The Problem With Circuit Breakers

Real distributed systems are rarely a single box you can call healthy or broken. Picture a common design instead. A router receives every request and sends it to one of several storage shards, based on the key. Keys starting with A through H go to the first shard. Keys starting with I through R go to the second. Keys starting with S through Z go to the third.

Now think about how this system fails. The router could fail, but routers are usually simple and easy to scale, so that is less likely. A more realistic failure is one shard getting overloaded. Say a huge fan convention is happening in town, and thousands of people with names starting with A through H are all trying to sign up at the same moment. The first shard gets crushed. The other two are nearly idle. Requests for A through H keys start failing while requests for every other key keep working fine.

Now ask what the circuit breaker should do. It has to answer one question. Is this database down?

If it says yes, it trips, and now people whose names start with J or T can’t use the service either, even though their shard is completely healthy. The breaker made things worse for exactly the users who had no problem.

If it says no, it stays closed, and then it is not protecting anything. A breaker that never trips is useless.

There is no right answer, because the truth is more specific than yes or no. Some calls will succeed and some will fail. A breaker that watches the whole dependency as one single thing has no way to separate a failing shard from the healthy ones sitting right next to it.

The same problem shows up in cell-based architectures. These systems split themselves into isolated cells on purpose, so a failure in one cell stays contained. A circuit breaker that trips because one cell is unhealthy can make the whole system look broken from outside. That defeats the reason cells were built in the first place.

## Can We Fix It?

To do the right thing in a sharded or cell-based system, a breaker has to predict something very specific. Will this particular call, with these particular parameters, work? There are several ways people try to answer that. Three of them are worth walking through.

The first is **tight coupling**. The client learns enough about the service’s internal layout to make a smarter decision. It knows which shard a key lives on, and it can tell which shards are struggling. This can work if the guesses are good, and it is like putting a separate breaker in front of every shard. The cost is that it breaks the clean line between client and service. Once the client depends on internal details, nobody can change the service without also changing the client, and that makes every future change harder.

The second is **server information**. When the service is overloaded, it says so, and it says which type of request is the problem. Something like “I’m overloaded for this kind of request.” The client then acts like a small circuit breaker for just that case. This approach exists in real systems, but it adds a lot of complexity to build and maintain.

The third is **statistical inference**. Use observed behavior to estimate which requests are likely to fail. This can work, but it brings its own failure mode. If production traffic ever looks meaningfully different from whatever the model was trained on, the predictions stop meaning much, right when you need them most.

Underneath all three is a bigger tension. Modern distributed systems are built to fail partially. They keep serving some customers even when they can’t serve everyone. A circuit breaker scoped too broadly works against that. It can turn a partial failure into something that looks complete, on purpose, even when most of the system is still fine. Those two design ideas can end up fighting each other, so it is worth thinking that through before putting a breaker anywhere.

## Retry Strategies, Laid Out Side by Side

Circuit breakers are one answer to the retry problem. Token buckets are another. To compare them fairly, it helps to line up all the options. There are four.

**No retries**. A client makes a call. If it fails, the client gives up and moves on.

**N retries**. A client makes a call. If it fails, the client tries again, up to N times, no matter what.

**Adaptive retries**, sometimes explained as a retry budget. Think of it as a small savings account. Successful calls make small deposits, say a tenth of a token each. Every retry withdraws one full token. A client can only retry when it has at least one whole token saved. So ten successful calls earn one retry. When the service is healthy, the account fills up and retries are available. When failures pile up, the account drains, and retries stop on their own. This is one common way to build a retry budget. The exact numbers and mechanics vary between implementations, but the idea stays the same, success buys you room to retry, and failure spends it.

Retry circuit breaker. The client tracks its recent failure rate. If the rate is below a threshold, it retries up to N times. If the rate is above the threshold, it doesn’t retry at all.

Each of these has an obvious weakness. No retries throws away failures that a second attempt would have fixed. N retries keeps adding traffic during a real outage, which feeds the retry storm from part one. The other two try to sit in the middle. So how well do they actually work?

## What Happens When There Are Many Clients

Both the adaptive approach and the circuit breaker approach depend on each client estimating the true failure rate by itself. The breaker does it openly, with a failure threshold. The token bucket does it quietly, through how many tokens are in the account.

When there are only a few clients, each one sees plenty of traffic, and its estimate lands close to the truth. When there are many clients, each sending only a little traffic, the estimates spread out and get noisy. This matters a lot in serverless and container-based systems, where clients are numerous and short-lived, and each one does very little work. Compare that to a large multi-threaded application, where one client sees the activity of hundreds of threads and builds a much better picture.

With many low-volume clients, each one has too little information to accurately judge whether the dependency is actually healthy. A circuit breaker ends up making a trip-or-not decision from a small, noisy sample, and small noisy samples cross the threshold more easily than they should, so it trips too early and starts behaving like the no-retries strategy. A locally managed retry budget has the opposite problem. Each client’s own account barely drains, since it only sees a sliver of the total traffic, so it can stay full even while the dependency is unhealthy overall, and it starts behaving like plain N retries instead.

There is a way around this. Let the clients share their state with each other. But that adds a lot of complexity, because clients would need to find each other and talk to each other. It is a large price for a small piece of extra information.

## What Each Strategy Actually Optimizes For

The answer depends on what you want. The perfect solution would add no extra load and still succeed every time, no matter how badly the service is failing. That cannot exist, for a simple reason. Clients have no way of knowing which requests will succeed. The only tool they have is trying.

So aim lower. Most applications want two things. A high success rate when the server failure rate is low, and not too much extra load when it is high. No retries fails the first goal. N retries fails the second. The adaptive and circuit breaker approaches both do better, but in different ways.

The circuit breaker adds no extra load at high failure rates, which is great. Its weakness is that it is either fully retrying or fully not retrying, and it can flip back and forth between the two. The adaptive approach doesn’t behave that way. It tends to do better at lower failure rates, but it does add some extra load at higher failure rates, and that amount can be tuned.

Neither one is a clear winner. Each is a reasonable choice that trades one weakness for another, and the right pick depends on which weakness hurts your system least.

## Where This Leaves Us

Part one showed that backoff and jitter control when retries happen. This part showed that circuit breakers and retry budgets constrain retries in different ways. A breaker stops retries based on the failure conditions it observes. A retry budget limits how much retry traffic a client is allowed to generate, regardless of why. Both have real limits. Breakers struggle in sharded systems and cell-based systems, where a partial failure looks like a total one if the breaker’s scope is too wide. Retry budgets and breakers both struggle when there are lots of small clients that each know very little.

Everything so far has been the client’s side of the story. The client decides whether to retry, how long to wait, and when to stop. But the server is not helpless either. It is the one being overwhelmed, and it has options of its own. It can start turning requests away on purpose to protect the work it is already doing, and it can tell clients to slow down. That is where the next part picks up, with load shedding and backpressure.

If you have ever seen a circuit breaker trip when it shouldn’t have, or fail to trip when it should have, I would like to hear what that looked like.

---

**Sources**

Marc Brooker, [Will circuit breakers solve my problems?](https://brooker.co.za/blog/2022/02/16/circuit-breakers.html)

Marc Brooker, [Fixing retries with token buckets and circuit breakers](https://brooker.co.za/blog/2022/02/28/retries.html)
