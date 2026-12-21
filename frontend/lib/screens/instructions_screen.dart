import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';
import 'exam_screen.dart';

class InstructionsScreen extends StatefulWidget {
  final ExamSummary exam;
  final String studentCode;
  const InstructionsScreen({super.key, required this.exam, required this.studentCode});
  @override
  State<InstructionsScreen> createState() => _InstructionsScreenState();
}

class _InstructionsScreenState extends State<InstructionsScreen> {
  bool _busy = false;

  Future<void> _begin() async {
    setState(() => _busy = true);
    try {
      // Tai de + tao luot thi; dong ho dem nguoc chay ngay khi vao man hinh lam bai
      final detail = await Api.exam(widget.exam.id);
      final attemptId = await Api.start(widget.exam.id, widget.studentCode);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => ExamScreen(detail: detail, attemptId: attemptId)));
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.exam;
    return Scaffold(
      appBar: AppBar(title: const Text('Hướng dẫn làm bài thi')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(color: kDark, borderRadius: BorderRadius.circular(14)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(e.code, style: const TextStyle(fontFamily: 'monospace', color: Colors.white70)),
            const SizedBox(height: 6),
            Text(e.title, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
            const Divider(color: Colors.white24, height: 24),
            Text('${e.totalQuestions} câu hỏi   •   ${e.durationMinutes} phút', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
          ]),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: cardBox(),
          child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Quy định làm bài', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            SizedBox(height: 10),
            _Rule('Đồng hồ đếm ngược bắt đầu chạy ngay khi bạn vào thi.'),
            _Rule('Bạn có thể đổi hoặc xóa đáp án trước khi nộp bài.'),
            _Rule('Hệ thống tự động nộp bài và khóa đáp án khi hết giờ.'),
            _Rule('Không thoát ứng dụng trong quá trình làm bài.', warn: true),
          ]),
        ),
      ]),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: FilledButton(
            onPressed: _busy ? null : _begin,
            child: _busy ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Bắt đầu làm bài'),
          ),
        ),
      ),
    );
  }
}

class _Rule extends StatelessWidget {
  final String text;
  final bool warn;
  const _Rule(this.text, {this.warn = false});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(warn ? Icons.warning_amber_rounded : Icons.check_circle_outline, size: 18, color: warn ? Colors.orange : kOk),
          const SizedBox(width: 8),
          Expanded(child: Text(text)),
        ]),
      );
}
