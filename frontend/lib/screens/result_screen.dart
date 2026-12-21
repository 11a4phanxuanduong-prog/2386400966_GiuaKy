import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';
import 'review_screen.dart';

class ResultScreen extends StatelessWidget {
  final ExamResult result;
  final ExamDetail detail;
  const ResultScreen({super.key, required this.result, required this.detail});

  @override
  Widget build(BuildContext context) {
    final r = result;
    final acc = r.total == 0 ? 0 : (r.correct * 100 / r.total).round();
    // Thong ke theo Part tu danh sach review
    final parts = <int, List<int>>{}; // part -> [dung, tong]
    for (final it in r.review) {
      final p = parts.putIfAbsent(it.part, () => [0, 0]);
      p[1]++;
      if (it.isCorrect) p[0]++;
    }
    return PopScope(
      canPop: false,
      child: Scaffold(
        appBar: AppBar(automaticallyImplyLeading: false, title: const Text('Kết quả bài thi')),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(color: kDark, borderRadius: BorderRadius.circular(16)),
            child: Column(children: [
              const CircleAvatar(radius: 22, backgroundColor: Color(0xFF16A34A), child: Icon(Icons.emoji_events, color: Colors.white)),
              const SizedBox(height: 12),
              Text(r.autoSubmitted ? 'Hết giờ! Bài thi đã được nộp tự động' : 'Chúc mừng! Bạn đã hoàn thành bài thi', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(r.examTitle, style: const TextStyle(color: Colors.white70)),
              const SizedBox(height: 10),
              Text.rich(TextSpan(children: [
                TextSpan(text: '${r.score}', style: const TextStyle(color: Colors.white, fontSize: 40, fontWeight: FontWeight.w800)),
                const TextSpan(text: ' / 495', style: TextStyle(color: Colors.white70, fontSize: 18)),
              ])),
              Container(
                margin: const EdgeInsets.only(top: 8), padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(color: Colors.white12, borderRadius: BorderRadius.circular(99)),
                child: Text('Độ chính xác: $acc%', style: const TextStyle(color: Colors.white, fontSize: 12)),
              ),
            ]),
          ),
          const SizedBox(height: 12),
          Row(children: [
            _stat('Câu đúng', r.correct, kOk), const SizedBox(width: 8),
            _stat('Câu sai', r.wrong, kBad), const SizedBox(width: 8),
            _stat('Bỏ trống', r.skipped, Colors.black87),
          ]),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16), decoration: cardBox(),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Tóm tắt kết quả theo Part', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
              const SizedBox(height: 10),
              for (final e in (parts.entries.toList()..sort((a, b) => a.key.compareTo(b.key))))
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Column(children: [
                    Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                      Text('Part ${e.key}'),
                      Text('${e.value[0]}/${e.value[1]}', style: const TextStyle(fontWeight: FontWeight.w700, color: kDark)),
                    ]),
                    const SizedBox(height: 4),
                    ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: e.value[1] == 0 ? 0 : e.value[0] / e.value[1], minHeight: 8, color: kPrimary, backgroundColor: const Color(0xFFEEF0F6))),
                  ]),
                ),
            ]),
          ),
          const SizedBox(height: 14),
          FilledButton(onPressed: () => _review(context, ReviewFilter.all), child: const Text('Xem đáp án chi tiết')),
          const SizedBox(height: 8),
          OutlinedButton(
            style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46), foregroundColor: kBad, side: const BorderSide(color: kBad)),
            onPressed: () => _review(context, ReviewFilter.wrong),
            child: Text('Ôn lại câu trả lời sai (${r.wrong})'),
          ),
          const SizedBox(height: 8),
          OutlinedButton(
            style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46)),
            onPressed: () => Navigator.of(context).popUntil((r) => r.isFirst),
            child: const Text('Về trang chủ'),
          ),
        ]),
      ),
    );
  }

  void _review(BuildContext c, ReviewFilter f) =>
      Navigator.of(c).push(MaterialPageRoute(builder: (_) => ReviewScreen(result: result, detail: detail, initial: f)));

  Widget _stat(String label, int n, Color color) => Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12), decoration: cardBox(),
          child: Column(children: [
            Text(label, style: const TextStyle(color: kMuted, fontSize: 12)),
            Text('$n', style: TextStyle(color: color, fontSize: 24, fontWeight: FontWeight.w800)),
          ]),
        ),
      );
}
