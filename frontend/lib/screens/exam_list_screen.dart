import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';
import 'instructions_screen.dart';

class ExamListScreen extends StatefulWidget {
  final String studentCode;
  const ExamListScreen({super.key, required this.studentCode});
  @override
  State<ExamListScreen> createState() => _ExamListScreenState();
}

class _ExamListScreenState extends State<ExamListScreen> {
  late Future<List<ExamSummary>> _future = Api.exams();
  String _q = '';

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: const Text('Danh sách đề thi'),
          actions: [Padding(padding: const EdgeInsets.only(right: 14), child: Center(child: Text(widget.studentCode, style: const TextStyle(color: kMuted))))],
        ),
        body: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: TextField(
              decoration: const InputDecoration(
                hintText: 'Tìm tên đề, mã đề…', prefixIcon: Icon(Icons.search),
                filled: true, fillColor: Colors.white, border: OutlineInputBorder(),
              ),
              onChanged: (v) => setState(() => _q = v.toLowerCase()),
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () async => setState(() => _future = Api.exams()),
              child: FutureBuilder<List<ExamSummary>>(
                future: _future,
                builder: (context, snap) {
                  if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
                  if (snap.hasError) {
                    return ListView(children: [
                      Padding(padding: const EdgeInsets.all(32), child: Text('${snap.error}', textAlign: TextAlign.center, style: const TextStyle(color: kBad))),
                      Center(child: TextButton(onPressed: () => setState(() => _future = Api.exams()), child: const Text('Thử lại'))),
                    ]);
                  }
                  final list = snap.data!.where((e) => e.title.toLowerCase().contains(_q) || e.code.toLowerCase().contains(_q)).toList();
                  if (list.isEmpty) return ListView(children: const [Padding(padding: EdgeInsets.all(32), child: Center(child: Text('Chưa có đề thi nào được mở.', style: TextStyle(color: kMuted))))]);
                  return ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: list.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (_, i) => _ExamCard(exam: list[i], studentCode: widget.studentCode),
                  );
                },
              ),
            ),
          ),
        ]),
      );
}

class _ExamCard extends StatelessWidget {
  final ExamSummary exam;
  final String studentCode;
  const _ExamCard({required this.exam, required this.studentCode});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(14),
        decoration: cardBox(),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: BoxDecoration(color: const Color(0xFFCDF5DC), borderRadius: BorderRadius.circular(99)),
              child: const Text('Đang mở', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            ),
            Text(exam.code, style: const TextStyle(fontFamily: 'monospace', fontSize: 12, color: kMuted)),
          ]),
          const SizedBox(height: 8),
          Text(exam.title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Row(children: [
            const Icon(Icons.library_books_outlined, size: 16, color: kMuted), const SizedBox(width: 4),
            Text('${exam.totalQuestions} câu', style: const TextStyle(color: kMuted)),
            const SizedBox(width: 16),
            const Icon(Icons.timer_outlined, size: 16, color: kMuted), const SizedBox(width: 4),
            Text('${exam.durationMinutes} phút', style: const TextStyle(color: kMuted)),
          ]),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => InstructionsScreen(exam: exam, studentCode: studentCode))),
            child: const Text('Bắt đầu'),
          ),
        ]),
      );
}
