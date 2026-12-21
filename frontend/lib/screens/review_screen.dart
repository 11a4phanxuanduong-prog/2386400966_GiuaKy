import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';

enum ReviewFilter { all, wrong, skipped, right }

class ReviewScreen extends StatefulWidget {
  final ExamResult result;
  final ExamDetail detail;
  final ReviewFilter initial;
  const ReviewScreen({super.key, required this.result, required this.detail, required this.initial});
  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  late ReviewFilter _f = widget.initial;

  @override
  Widget build(BuildContext context) {
    final r = widget.result;
    final qs = {for (final q in widget.detail.questions) q.id: q};
    final items = r.review.where((i) => switch (_f) {
          ReviewFilter.all => true,
          ReviewFilter.wrong => i.selected != null && !i.isCorrect,
          ReviewFilter.skipped => i.selected == null,
          ReviewFilter.right => i.isCorrect,
        }).toList();
    final labels = {
      ReviewFilter.all: 'Tất cả (${r.review.length})',
      ReviewFilter.wrong: 'Sai (${r.wrong})',
      ReviewFilter.skipped: 'Bỏ trống (${r.skipped})',
      ReviewFilter.right: 'Đúng (${r.correct})',
    };
    return Scaffold(
      appBar: AppBar(title: const Text('Xem lại đáp án chi tiết')),
      body: Column(children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.all(12),
          child: Row(children: [
            for (final e in labels.entries)
              Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(label: Text(e.value), selected: _f == e.key, onSelected: (_) => setState(() => _f = e.key))),
          ]),
        ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
            itemCount: items.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (_, i) => _card(items[i], qs[items[i].questionId]!),
          ),
        ),
      ]),
    );
  }

  String _opt(Question q, String? label) {
    if (label == null) return 'Bỏ trống';
    final o = q.options.where((o) => o.label == label);
    return o.isEmpty ? label : '$label. ${o.first.content}';
  }

  Widget _card(ReviewItem it, Question q) {
    final skipped = it.selected == null;
    final color = it.isCorrect ? kOk : (skipped ? kMuted : kBad);
    final tag = it.isCorrect ? 'Đúng' : (skipped ? 'Bỏ trống' : 'Sai');
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: cardBox(border: color),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Câu ${it.number} • Part ${it.part}', style: const TextStyle(fontWeight: FontWeight.w700, color: kDark)),
          Text(tag, style: TextStyle(color: color, fontWeight: FontWeight.w700)),
        ]),
        const SizedBox(height: 8),
        Text(q.content ?? '(Điền khuyết đoạn văn)', style: const TextStyle(fontSize: 15)),
        const SizedBox(height: 8),
        if (!it.isCorrect)
          _line('Bạn chọn: ${_opt(q, it.selected)}', const Color(0xFFFDE8E7), kBad),
        _line('Đáp án đúng: ${_opt(q, it.correctLabel)}', const Color(0xFFE3F8EC), kOk),
        if (it.hint != null && it.hint!.isNotEmpty)
          Container(
            width: double.infinity, margin: const EdgeInsets.only(top: 6), padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: const Color(0xFFF3F0FF), borderRadius: BorderRadius.circular(8)),
            child: Text.rich(TextSpan(children: [
              const TextSpan(text: 'Giải thích đáp án\n', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
              TextSpan(text: it.hint!),
            ])),
          ),
      ]),
    );
  }

  Widget _line(String t, Color bg, Color fg) => Container(
        width: double.infinity, margin: const EdgeInsets.only(top: 6), padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8)),
        child: Text(t, style: TextStyle(color: fg, fontWeight: FontWeight.w600)),
      );
}
