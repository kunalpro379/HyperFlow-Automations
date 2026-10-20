"""XML Integration"""
import xml.etree.ElementTree as ET,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='parse':
                root=ET.fromstring(params.get('xml',''))
                return self._elem_to_dict(root)
            elif action=='build':
                root=self._dict_to_elem('root',params.get('data',{}))
                return {'xml':ET.tostring(root,encoding='unicode')}
            elif action=='extract':
                root=ET.fromstring(params.get('xml',''))
                path=params.get('path','')
                elem=root.find(path)
                return {'value':elem.text if elem is not None else None}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
    def _elem_to_dict(self,elem):
        d={'tag':elem.tag,'text':elem.text.strip() if elem.text else '','attrib':elem.attrib}
        for child in elem:
            d[child.tag]=self._elem_to_dict(child)
        return d
    def _dict_to_elem(self,tag,data):
        elem=ET.Element(tag)
        for k,v in data.items():
            if isinstance(v,dict):elem.append(self._dict_to_elem(k,v))
            else:elem.set(k,str(v))
        return elem
