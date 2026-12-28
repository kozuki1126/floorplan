"""Fabricated post-poll snapshots; no child launch, no Blender."""
import unittest
import guard as g
from test_guard import env,row
def obs(live=(),escaped=(),e=None,tot=0):return list(live),list(escaped),e if e is not None else env(),tot
class ExitRace(unittest.TestCase):
 def test_old_direct_child_then_fresh_empty(self):
  stale=obs([row(17,1,17,17)],tot=1);self.assertTrue(g.check_observation(stale,1))
  calls=[]
  def fresh():calls.append(1);return obs()
  self.assertIsNone(g.post_poll_exit(fresh,lambda:2));self.assertEqual(calls,[1])
 def test_true_remaining_descendant_stops_single_snapshot(self):
  calls=[]
  def fresh():calls.append(1);return obs([row(18,1,17,17)],tot=1)
  with self.assertRaisesRegex(ValueError,'own-child-exited-with-live-descendants'):g.post_poll_exit(fresh,lambda:2)
  self.assertEqual(calls,[1])
 def test_fresh_escaped_descendant_fails(self):
  with self.assertRaisesRegex(ValueError,'own-process-escaped-session'):g.post_poll_exit(lambda:obs(escaped=[18]),lambda:2)
 def test_fresh_host_reserve_fails_even_when_empty(self):
  with self.assertRaisesRegex(ValueError,'host-memory-reserve'):g.post_poll_exit(lambda:obs(e=env(avail=g.RESERVE-1)),lambda:2)
 def test_fresh_rss_fails(self):
  with self.assertRaisesRegex(ValueError,'own-concurrent-rss-soft-ceiling'):g.post_poll_exit(lambda:obs([row(18,1,17,17)],tot=g.OWN+1),lambda:2)
 def test_fresh_time_fails(self):
  with self.assertRaisesRegex(ValueError,'own-timeout'):g.post_poll_exit(lambda:obs(),lambda:g.TIMEOUT+1)
 def test_fresh_read_failure_is_not_success(self):
  def fail():raise ValueError('proc-live-rss-missing')
  with self.assertRaisesRegex(ValueError,'proc-live-rss-missing'):g.post_poll_exit(fail,lambda:2)
if __name__=='__main__':unittest.main()
