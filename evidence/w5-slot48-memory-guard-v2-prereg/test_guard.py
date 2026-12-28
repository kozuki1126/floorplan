"""Pure fabricated /proc and metric tests; no subprocess, no renderer."""
import unittest
import guard as g
def env(avail=g.START,disk=g.DISK,cap=None,current=0,visible=False):
 return {'memKiB':{'MemAvailable':avail},'tmpFreeKiB':disk,'cgroup':{'observable':visible,'maxBytes':cap,'currentBytes':current}}
def row(pid,ppid,pgid,sid,start=100,state='S'):return {'pid':pid,'ppid':ppid,'pgid':pgid,'sid':sid,'startTicks':start,'state':state}
class Guard(unittest.TestCase):
 def test_start_exact(self):g.gate(env(),True)
 def test_start_below(self):
  with self.assertRaisesRegex(ValueError,'host-memory-start'):g.gate(env(g.START-1),True)
 def test_runtime_exact(self):g.gate(env(g.RESERVE),False)
 def test_runtime_below(self):
  with self.assertRaisesRegex(ValueError,'host-memory-reserve'):g.gate(env(g.RESERVE-1),False)
 def test_tmp_reserve(self):
  with self.assertRaisesRegex(ValueError,'tmp-space-reserve'):g.gate(env(disk=g.DISK-1),True)
 def test_visible_cgroup(self):
  g.gate(env(cap=g.START*1024+10,current=10,visible=True),True)
  with self.assertRaisesRegex(ValueError,'cgroup-memory-headroom'):g.gate(env(cap=g.START*1024+10,current=11,visible=True),True)
 def test_cgroup_hidden_is_explicit_nonhard(self):g.gate(env(visible=False),True)
 def test_memory_parse(self):
  self.assertEqual(g.meminfo('MemTotal: 20 kB\nMemAvailable: 10 kB\nSwapTotal: 0 kB\nSwapFree: 0 kB\n')['MemAvailable'],10)
 def test_memory_malformed(self):
  with self.assertRaises(ValueError):g.meminfo('MemTotal: 20 MB\n')
 def test_stat_comm_parentheses(self):
  s='17 (a b)c) S 1 17 17 '+('0 '*15)+'123 0'
  self.assertEqual(g.statparse(s),row(17,1,17,17,123))
 def test_status_parse(self):self.assertEqual(g.statusparse('VmRSS: 10 kB\nVmHWM: 13 kB\nThreads: 3\n'),{'VmRSS':10,'VmHWM':13})
 def test_group_tree_exclude_unrelated(self):
  a={17:row(17,1,17,17),18:row(18,17,17,17),19:row(19,18,17,17),20:row(20,1,20,20)}
  self.assertEqual(g.tree(a,17,{}),({17,18,19},[]))
 def test_orphan_in_same_group(self):
  self.assertEqual(g.tree({18:row(18,1,17,17),22:row(22,1,22,22)},17,{}),({18},[]))
 def test_escaped_descendants(self):
  a={17:row(17,1,17,17),18:row(18,17,18,18),19:row(19,18,18,18)}
  self.assertEqual(g.tree(a,17,{}),({17},[18,19]))
 def test_observed_escape_orphan_pid_reuse(self):
  a={18:row(18,1,18,18,100),19:row(19,1,19,19,200)}
  self.assertEqual(g.tree(a,17,{18:100,19:100}),(set(),[18]))
if __name__=='__main__':unittest.main()
