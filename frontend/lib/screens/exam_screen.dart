import 'dart:async';

import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';
import 'result_screen.dart';

class ExamScreen extends StatefulWidget {
  final ExamDetail detail;
  final int attemptId;
  const ExamScreen({super.key, required this.detail, required this.attemptId});
  @override
  State<ExamScreen> createState() => _ExamScreenState();
}

class _ExamScreenState extends State<ExamScreen> {
  static const _warnAt = 300; // canh bao khi con 5 phut
  static const _urgentAt = 60;

  late final DateTime _end = DateTime.now().add(Duration(minutes: widget.detail.durationMinutes));
  final Map<int, String> _answers = {}; // luu tam thoi cau tra loi: question_id -> A..D
  final Set<int> _flagged = {};
  late int _remaining = widget.detail.durationMinutes * 60;
  Timer? _timer;
  int _index = 0;
  bool _locked = false, _submitting = false, _showGrid = false;
  bool _warned = false, _urgent = false;

  List<Question> get _qs => widget.detail.questions;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _tick() {
    final left = _end.difference(DateTime.now()).inSeconds;
    if (left <= 0) {
      _timer?.cancel();
      setState(() {
        _remaining = 0;
        _locked = true; // khoa quyen chon dap an
      });
      _submit(auto: true);
      return;
    }
    setState(() => _remaining = left);
    if (left <= _warnAt && !_warned) {
      _warned = true;
      _toast('Chỉ còn 5 phút! Hãy kiểm tra lại bài làm.');
    }
    if (left <= _urgentAt && !_urgent) {
      _urgent = true;
      _toast('Còn dưới 1 phút, bài sẽ tự động nộp!');
    }
  }

  void _toast(String m) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(m), backgroundColor: Colors.orange.shade800));

  String get _clock {
    final m = (_remaining ~/ 60).toString().padLeft(2, '0');
    final s = (_remaining % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  Future<void> _confirmSubmit() async {
    final left = _qs.length - _answers.length;
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Nộp bài?'),
        content: Text(left > 0 ? 'Bạn còn $left câu chưa làm. Bạn có chắc chắn muốn nộp bài?' : 'Bạn đã trả lời tất cả các câu. Nộp bài ngay?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Làm tiếp')),
          FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(90, 40)), onPressed: () => Navigator.pop(c, true), child: const Text('Nộp bài')),
        ],
      ),
    );
    if (ok == true) _submit();
  }

  Future<void> _submit({bool auto = false}) async {
    if (_submitting) return;
    setState(() => _submitting = true);
    while (true) {
      try {
        final result = await Api.submit(widget.attemptId, _answers);
        _timer?.cancel();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => ResultScreen(result: result, detail: widget.detail)));
        return;
      } on ApiException catch (e) {
        if (!mounted) return;
        // Loi mang: giu nguyen dap an, cho nguoi dung nop lai
        final retry = await showDialog<bool>(
          context: context,
          barrierDismissible: false,
          builder: (c) => AlertDialog(
            title: const Text('Nộp bài chưa thành công'),
            content: Text(e.message),
            actions: [
              if (!auto) TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Đóng')),
              FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(90, 40)), onPressed: () => Navigator.pop(c, true), child: const Text('Nộp lại')),
            ],
          ),
        );
        if (retry != true) {
          setState(() => _submitting = false);
          return;
        }
      }
    }
  }

  void _select(Question q, String label) {
    if (_locked) return;
    setState(() => _answers[q.id] = label);
  }

  void _go(int i) => setState(() => _index = i.clamp(0, _qs.length - 1));

  @override
  Widget build(BuildContext context) {
    final q = _qs[_index];
    final passage = q.passageId == null ? null : widget.detail.passages[q.passageId];
    final selected = _answers[q.id];
    final low = _remaining <= _warnAt;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _toast('Hãy nộp bài trước khi thoát.');
      },
      child: Scaffold(
        body: SafeArea(
          child: Column(children: [
            Container(
              color: kDark,
              padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(widget.detail.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16)),
                    Text('Chưa làm: ${_qs.length - _answers.length}/${_qs.length}', style: const TextStyle(color: Colors.white70, fontSize: 12)),
                  ]),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: low ? kBad : Colors.white24, borderRadius: BorderRadius.circular(8)),
                  child: Row(children: [
                    const Icon(Icons.timer_outlined, size: 16, color: Colors.white), const SizedBox(width: 4),
                    Text(_clock, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
                  ]),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: const Color(0xFF7C5CFF), minimumSize: const Size(0, 36), padding: const EdgeInsets.symmetric(horizontal: 12)),
                  onPressed: _submitting || _locked ? null : _confirmSubmit,
                  child: const Text('Nộp bài'),
                ),
              ]),
            ),
            if (_locked)
              Container(width: double.infinity, color: kBad, padding: const EdgeInsets.all(6), child: const Text('Hết giờ — đang nộp bài…', textAlign: TextAlign.center, style: TextStyle(color: Colors.white)))
            else if (low)
              Container(width: double.infinity, color: Colors.orange.shade100, padding: const EdgeInsets.all(6), child: const Text('Sắp hết giờ! Hãy kiểm tra lại bài làm.', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFF8A4B00), fontWeight: FontWeight.w600))),
            InkWell(
              onTap: () => setState(() => _showGrid = !_showGrid),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                child: Row(children: [
                  const Icon(Icons.grid_view, size: 18, color: kDark), const SizedBox(width: 8),
                  Text('Bảng câu hỏi (${_qs.map((q) => q.number).reduce((a, b) => a < b ? a : b)}–${_qs.map((q) => q.number).reduce((a, b) => a > b ? a : b)})', style: const TextStyle(fontWeight: FontWeight.w600)),
                  const Spacer(),
                  Icon(_showGrid ? Icons.expand_less : Icons.expand_more),
                ]),
              ),
            ),
            if (_showGrid) _grid(),
            const Divider(height: 1),
            Expanded(
              child: ListView(padding: const EdgeInsets.all(14), children: [
                if (passage != null)
                  Container(
                    padding: const EdgeInsets.all(14), margin: const EdgeInsets.only(bottom: 12), decoration: cardBox(),
                    child: Text(passage, style: const TextStyle(fontSize: 15, height: 1.5)),
                  ),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: cardBox(),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3), decoration: BoxDecoration(color: const Color(0xFFEEE9FF), borderRadius: BorderRadius.circular(6)),
                          child: Text('Câu ${q.number}', style: const TextStyle(color: kDark, fontWeight: FontWeight.w700))),
                      const SizedBox(width: 8), Text('Part ${q.part}', style: const TextStyle(color: kMuted)),
                      const Spacer(),
                      OutlinedButton(onPressed: _locked || selected == null ? null : () => setState(() => _answers.remove(q.id)), child: const Text('Xóa chọn')),
                      const SizedBox(width: 6),
                      OutlinedButton.icon(
                        onPressed: () => setState(() => _flagged.contains(q.id) ? _flagged.remove(q.id) : _flagged.add(q.id)),
                        icon: Icon(_flagged.contains(q.id) ? Icons.bookmark : Icons.bookmark_border, size: 16),
                        label: const Text('Xem lại'),
                      ),
                    ]),
                    const SizedBox(height: 14),
                    Text(q.content ?? 'Chọn từ/cụm từ phù hợp điền vào chỗ trống ${q.number}:', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600, height: 1.4)),
                    const SizedBox(height: 12),
                    for (var i = 0; i < q.options.length; i++) _option(q, i, selected),
                    const Divider(),
                    Row(children: [
                      const Icon(Icons.cloud_done_outlined, size: 16, color: kOk), const SizedBox(width: 4),
                      Text(selected == null ? 'Chưa chọn đáp án' : 'Đã lưu tạm đáp án', style: const TextStyle(color: kOk, fontSize: 12)),
                    ]),
                  ]),
                ),
              ]),
            ),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: kBorder))),
              child: Row(children: [
                Expanded(child: OutlinedButton(onPressed: _index == 0 ? null : () => _go(_index - 1), child: const Text('‹ Câu trước'))),
                Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: Text('${_index + 1} / ${_qs.length}', style: const TextStyle(fontWeight: FontWeight.w600))),
                Expanded(child: FilledButton(onPressed: _index == _qs.length - 1 ? null : () => _go(_index + 1), child: const Text('Câu tiếp ›'))),
              ]),
            ),
          ]),
        ),
      ),
    );
  }

  Widget _option(Question q, int i, String? selected) {
    final o = q.options[i];
    final on = selected == o.label;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: _locked ? null : () => _select(q, o.label),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: on ? const Color(0xFFEEE9FF) : Colors.white,
            border: Border.all(color: on ? kPrimary : kBorder, width: on ? 1.6 : 1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(children: [
            CircleAvatar(radius: 13, backgroundColor: on ? kPrimary : const Color(0xFFEEF0F6), child: Text('ABCD'[i], style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: on ? Colors.white : Colors.black87))),
            const SizedBox(width: 12),
            Expanded(child: Text(o.content, style: const TextStyle(fontSize: 15))),
          ]),
        ),
      ),
    );
  }

  Widget _grid() => Container(
        constraints: const BoxConstraints(maxHeight: 190),
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
        child: SingleChildScrollView(
          child: Wrap(spacing: 6, runSpacing: 6, children: [
            for (var i = 0; i < _qs.length; i++)
              GestureDetector(
                onTap: () => setState(() {
                  _index = i;
                  _showGrid = false;
                }),
                child: Container(
                  width: 40, height: 32, alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: i == _index ? kDark : (_answers.containsKey(_qs[i].id) ? const Color(0xFFD9D0FF) : const Color(0xFFEEF0F6)),
                    borderRadius: BorderRadius.circular(6),
                    border: _flagged.contains(_qs[i].id) ? Border.all(color: Colors.orange, width: 2) : null,
                  ),
                  child: Text('${_qs[i].number}', style: TextStyle(fontSize: 12, color: i == _index ? Colors.white : Colors.black87)),
                ),
              ),
          ]),
        ),
      );
}
