#!/usr/bin/env python3
"""Item namer, step 2: a softmax classifier on top of Apple's feature prints (features.swift).

The phone runs the same Vision feature print on each part of the photo, then one matrix multiply with these
weights: no Core ML model to ship or compile, and new kinds from the learning loop just add rows.
Writes <out>/namer.f32 (float32: (inputs + 1) x kinds, last row is the bias), labels.json order = columns,
and, when a small neural net beats the plain softmax, <out>/hidden.f32 ((dims + 1) x hidden, ReLU) that feeds it;
and metrics.json (top-1 and top-3 accuracy on test pictures it never saw).

Usage: python3 fit.py --feats feats --crops crops --out out
"""
import argparse
import json
import os

import numpy as np


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--feats', default='feats')
    p.add_argument('--crops', default='crops')
    p.add_argument('--out', default='out')
    p.add_argument('--epochs', type=int, default=400)
    p.add_argument('--decays', default='0.001,0.003,0.01,0.03,0.1', help='weight decays to try; the best on validation wins')
    p.add_argument('--hidden', default='512,1024,2048', help='small neural net sizes to try against the plain softmax ("" = none)')
    p.add_argument('--features', default='VNGenerateImageFeaturePrintRequest revision 2', help='what made the features (for metrics.json)')
    p.add_argument('--old', default='', help='folder with the namer the app ships now, to score on the same test pictures')
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    rng = np.random.default_rng(5)

    index = json.load(open(os.path.join(a.feats, 'index.json')))
    X = np.fromfile(os.path.join(a.feats, 'features.f32'), dtype=np.float32).reshape(len(index), -1)
    X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-8
    dims = X.shape[1]
    labels_info = {l['label']: l for l in json.load(open(os.path.join(a.crops, 'labels.json')))}
    kinds = sorted({r[1] for r in index if r[0] == 'train' and r[1] in labels_info})
    col = {k: n for n, k in enumerate(kinds)}
    keep = np.array([r[1] in col for r in index])
    y = np.array([col.get(r[1], -1) for r in index])
    is_test = np.array([r[0] == 'test' for r in index]) & keep
    train_all = np.where(np.array([r[0] == 'train' for r in index]) & keep)[0]
    rng.shuffle(train_all)
    n_val = len(train_all) // 10
    val, tr = train_all[:n_val], train_all[n_val:]
    print(f'{len(kinds)} kinds, {len(tr)} training, {len(val)} validation, {is_test.sum()} test pictures, {dims} features')

    # Inputs scaled so plain gradient steps behave; the scale is folded into the weights at the end.
    mean = X[tr].mean(0)
    scale = X[tr].std(0) + 1e-6
    Z = (X - mean) / scale
    Y = np.zeros((len(tr), len(kinds)), dtype=np.float32)
    Y[np.arange(len(tr)), y[tr]] = 1
    Zt = Z[tr]

    def probs(W, b, idx):
        s = Z[idx] @ W + b
        s -= s.max(1, keepdims=True)
        P = np.exp(s)
        return P / P.sum(1, keepdims=True)

    def acc(W, b, idx, top=1):
        if not len(idx):
            return 0.0
        best = np.argsort(-(Z[idx] @ W + b), axis=1)[:, :top]
        return float((best == y[idx][:, None]).any(1).mean())

    def train(decay):
        W = np.zeros((dims, len(kinds)), dtype=np.float32)
        b = np.zeros(len(kinds), dtype=np.float32)
        mW, vW, mb, vb = (np.zeros_like(W), np.zeros_like(W), np.zeros_like(b), np.zeros_like(b))
        lr, b1, b2 = 0.01, 0.9, 0.999
        best_val, best = -1, (W.copy(), b.copy())
        for t in range(1, a.epochs + 1):
            P = probs(W, b, tr)
            G = (P - Y) / len(tr)
            gW = Zt.T @ G + decay * W
            gb = G.sum(0)
            mW = b1 * mW + (1 - b1) * gW; vW = b2 * vW + (1 - b2) * gW * gW
            mb = b1 * mb + (1 - b1) * gb; vb = b2 * vb + (1 - b2) * gb * gb
            W -= lr * (mW / (1 - b1 ** t)) / (np.sqrt(vW / (1 - b2 ** t)) + 1e-8)
            b -= lr * (mb / (1 - b1 ** t)) / (np.sqrt(vb / (1 - b2 ** t)) + 1e-8)
            if t % 25 == 0:
                v = acc(W, b, val)
                if v > best_val:
                    best_val, best = v, (W.copy(), b.copy())
        print(f'  decay {decay}: training {acc(*best, tr[:5000]) * 100:.1f}%, validation {best_val * 100:.1f}%', flush=True)
        return best_val, best

    def mlp(h, drop=0.4, decay=1e-4, epochs=40, batch=256):
        """One hidden layer (ReLU) on the same features; mini-batch Adam with dropout, best epoch on validation."""
        r = np.random.default_rng(11)
        W1 = (r.standard_normal((dims, h)) * np.sqrt(2 / dims)).astype(np.float32)
        b1 = np.zeros(h, np.float32)
        W2 = (r.standard_normal((h, len(kinds))) * np.sqrt(1 / h)).astype(np.float32)
        b2 = np.zeros(len(kinds), np.float32)
        ps = [W1, b1, W2, b2]
        m = [np.zeros_like(q) for q in ps]
        v = [np.zeros_like(q) for q in ps]
        t, lr = 0, 1e-3
        best_val, best = -1, [q.copy() for q in ps]
        yt = y[tr]
        for ep in range(epochs):
            order = r.permutation(len(tr))
            for i in range(0, len(order), batch):
                bi = order[i:i + batch]
                Xb = Zt[bi]
                H = np.maximum(Xb @ W1 + b1, 0)
                mask = (r.random(H.shape) >= drop).astype(np.float32) / (1 - drop)
                Hd = H * mask
                s_ = Hd @ W2 + b2
                s_ -= s_.max(1, keepdims=True)
                P = np.exp(s_)
                P /= P.sum(1, keepdims=True)
                P[np.arange(len(bi)), yt[bi]] -= 1
                G = P / len(bi)
                gW2 = Hd.T @ G + decay * W2
                gb2 = G.sum(0)
                GH = (G @ W2.T) * mask * (H > 0)
                gW1 = Xb.T @ GH + decay * W1
                gb1 = GH.sum(0)
                t += 1
                for q, g, mq, vq in zip(ps, (gW1, gb1, gW2, gb2), m, v):
                    mq *= 0.9; mq += 0.1 * g
                    vq *= 0.999; vq += 0.001 * g * g
                    q -= lr * (mq / (1 - 0.9 ** t)) / (np.sqrt(vq / (1 - 0.999 ** t)) + 1e-8)
            if ep == epochs * 2 // 3:
                lr *= 0.3
            va = acc_mlp(ps, val)
            if va > best_val:
                best_val, best = va, [q.copy() for q in ps]
        print(f'  net {h}: training {acc_mlp(best, tr[:5000]) * 100:.1f}%, validation {best_val * 100:.1f}%', flush=True)
        return best_val, best

    def scores_mlp(ps, idx):
        W1, b1, W2, b2 = ps
        return np.maximum(Z[idx] @ W1 + b1, 0) @ W2 + b2

    def acc_mlp(ps, idx, top=1):
        best = np.argsort(-scores_mlp(ps, idx), axis=1)[:, :top]
        return float((best == y[idx][:, None]).any(1).mean())

    results = [(train(float(d)), float(d)) for d in a.decays.split(',')]
    (best_val, (W, b)), decay = max(results, key=lambda r: r[0][0])
    model = {'kind': 'softmax', 'decay': decay}
    score = lambda idx: Z[idx] @ W + b  # noqa: E731
    net = None
    for h in [int(v) for v in a.hidden.split(',') if v.strip()]:
        hv, hp = mlp(h)
        if hv > best_val + 0.005:
            best_val, net, model = hv, hp, {'kind': 'net', 'hidden': h}
    if net is not None:
        score = lambda idx: scores_mlp(net, idx)  # noqa: E731

    # Temperature so "75% sure" means about 75% right (nets tend to be overconfident); fit on validation.
    sv, yv = score(val), y[val]
    def nll(T):
        q = sv / T
        q = q - q.max(1, keepdims=True)
        return float(-(q[np.arange(len(yv)), yv] - np.log(np.exp(q).sum(1))).mean())
    T = min(np.arange(0.3, 5.01, 0.05), key=nll)
    model['temperature'] = round(float(T), 2)
    print(f'model: {model}', flush=True)

    test_idx = np.where(is_test)[0]
    def report(S, yy):
        S = S / T if S is not None else None
        S = S - S.max(1, keepdims=True)
        P = np.exp(S)
        P /= P.sum(1, keepdims=True)
        conf, pick = P.max(1), P.argmax(1)
        sure = {}
        for th in (0.3, 0.5, 0.6, 0.75, 0.9):
            mk = conf >= th
            sure[str(th)] = {'share': round(float(mk.mean()) * 100, 1),
                             'accuracy': round(float((pick[mk] == yy[mk]).mean()) * 100, 1) if mk.any() else None}
        top3 = np.argsort(-S, axis=1)[:, :3]
        return {'testAccuracy': round(float((pick == yy).mean()) * 100, 1),
                'testTop3Accuracy': round(float((top3 == yy[:, None]).any(1).mean()) * 100, 1), 'whenSure': sure}

    metrics = {
        'kinds': len(kinds),
        'trainingPictures': int(len(tr)),
        'testPictures': int(len(test_idx)),
        'validationAccuracy': round(best_val * 100, 1),
        'model': model,
        **report(score(test_idx), y[test_idx]),
        'features': a.features + ', L2-normalized',
    }
    # The namer the app ships now, on these same test pictures (its labels matched by name; unknown = wrong).
    if a.old and os.path.exists(os.path.join(a.old, 'namer.f32')):
        old_labels = [l['label'] for l in json.load(open(os.path.join(a.old, 'labels.json')))]
        Wo = np.fromfile(os.path.join(a.old, 'namer.f32'), dtype='<f4').reshape(-1, len(old_labels))
        if Wo.shape[0] == dims + 1 and not os.path.exists(os.path.join(a.old, 'hidden.f32')):
            So = X[test_idx] @ Wo[:-1] + Wo[-1]
            So -= So.max(1, keepdims=True)
            Po = np.exp(So)
            Po /= Po.sum(1, keepdims=True)
            names = np.array(old_labels)[Po.argmax(1)]
            truth = np.array(kinds)[y[test_idx]]
            conf = Po.max(1)
            old = {'testAccuracy': round(float((names == truth).mean()) * 100, 1), 'whenSure': {}}
            for th in (0.6, 0.75, 0.9):
                mk = conf >= th
                old['whenSure'][str(th)] = {'share': round(float(mk.mean()) * 100, 1),
                                            'accuracy': round(float((names[mk] == truth[mk]).mean()) * 100, 1) if mk.any() else None}
            metrics['oldNamerOnSameTest'] = old
    print(json.dumps(metrics))

    # Save. Inputs are x_norm; the standardizing and the temperature are folded into the weights.
    if net is None:
        W2 = (W / scale[:, None]) / T
        b2_ = (b - (mean / scale) @ W) / T
        hidden_path = os.path.join(a.out, 'hidden.f32')
        if os.path.exists(hidden_path):
            os.remove(hidden_path)
    else:
        W1, b1, Wn, bn = net
        H1 = W1 / scale[:, None]
        hb = b1 - (mean / scale) @ W1
        np.concatenate([H1, hb[None, :]], 0).astype('<f4').tofile(os.path.join(a.out, 'hidden.f32'))
        W2, b2_ = Wn / T, bn / T
    np.concatenate([W2, b2_[None, :]], 0).astype('<f4').tofile(os.path.join(a.out, 'namer.f32'))
    json.dump([{**labels_info[k], 'label': k} for k in kinds], open(os.path.join(a.out, 'labels.json'), 'w'), indent=1)
    json.dump(metrics, open(os.path.join(a.out, 'metrics.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
