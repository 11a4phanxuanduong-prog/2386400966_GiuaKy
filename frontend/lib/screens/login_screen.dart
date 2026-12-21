import 'package:flutter/material.dart';

import '../theme.dart';
import 'exam_list_screen.dart';

/// Chi can ma sinh vien (backend khong co mat khau).
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _code = TextEditingController();
  String? _error;

  void _go() {
    final c = _code.text.trim();
    if (c.isEmpty) return setState(() => _error = 'Vui lòng nhập mã sinh viên');
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => ExamListScreen(studentCode: c)));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: ListView(padding: const EdgeInsets.all(24), children: [
            const SizedBox(height: 40),
            Center(
              child: Container(
                width: 56, height: 56,
                decoration: BoxDecoration(color: kDark, borderRadius: BorderRadius.circular(14)),
                child: const Icon(Icons.school, color: Colors.white, size: 30),
              ),
            ),
            const SizedBox(height: 12),
            const Center(child: Text('TOEIC EXAM', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: kDark))),
            const SizedBox(height: 6),
            const Center(
              child: Text('Hệ thống thi & luyện tập TOEIC Reading dành cho sinh viên',
                  textAlign: TextAlign.center, style: TextStyle(color: kMuted)),
            ),
            const SizedBox(height: 60),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: cardBox(),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Vào làm bài', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                const SizedBox(height: 14),
                TextField(
                  controller: _code,
                  decoration: InputDecoration(
                    labelText: 'Mã sinh viên', errorText: _error,
                    prefixIcon: const Icon(Icons.badge_outlined), border: const OutlineInputBorder(),
                  ),
                  onSubmitted: (_) => _go(),
                ),
                const SizedBox(height: 16),
                FilledButton(onPressed: _go, child: const Text('Tiếp tục  →')),
              ]),
            ),
          ]),
        ),
      );
}
